let curr_port;
let reader;
let readableStreamClosed;
let readpromise;
var port_open = 0;
let str_out = '';
let option_selected = '';
let NMEA = [];
let data_lines = '';
let data_transmit = 0;
let record_flag = 0;
// let curr_index = 0;
// let end_index = 0;
// localStorage.setItem('NMEA_data', JSON.stringify(NMEA));

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function open_port() {
  const log = document.getElementById('TextAreaForTransmit');
  try {
    curr_port = await navigator.serial.requestPort();
    await curr_port.open({baudRate: 9600});
    port_open = 1;
  } catch (error) {
    log.innerHTML = error + '-open_port';
  }
}
function send_AJAX(data_val) {
  jQuery.ajax({
    url: 'transmit',
    type: 'POST',
    data: {'data': data_val, 'reason': option_selected},  // Parameters to send
    headers: {
      'X-CSRFToken': '{{ csrf_token }}'  // Include CSRF token for security
    },
    success: function(response) {
      jQuery('#response').text(response.result);
    },
    error: function(error) {
      console.log('Error:', error);
    }
  });
  // alert('Data Recorded successfully!');
}
function close_record_transmit() {
  record_flag = 0;
}

async function close_port_transmit() {
  const log = document.getElementById('TextAreaForTransmit');
  port_open = 0;
  try {
    reader.cancel();
    await readableStreamClosed.catch(() => {/* Ignore the error */});
    readpromise = curr_port.close();
    curr_port = null;
    reader = null;
    readableStreamClosed = null;
    if (option_selected == 'Record') {
      send_AJAX(str_out);
    } else {
      option_selected == 'close';
      send_AJAX('');
    }
    str_out = '';
    data_lines = '';
    log.innerHTML = NMEA.length + '\n';
    let i;
    for (i = 0; i < NMEA.length; i++) {
      log.innerHTML += NMEA[i];
    }
    // log.innerHTML += '\n' + myNMEAObject.getLength();
  } catch (error) {
    log.innerHTML = error + '-closeport';
  }
}

async function disconnectSerial_transmit() {
  port_open = 0;
}

async function transmitlive() {
  const log = document.getElementById('TextAreaForTransmit');
  if (port_open == 0) {
    log.innerHTML = '\nNo port Selected!\n';
    return;
  } else {
    try {
      const decoder = new TextDecoderStream();
      option_selected = 'Transmit_Live';
      readableStreamClosed = curr_port.readable.pipeTo(decoder.writable);

      const inputStream = decoder.readable;
      reader = null;
      reader = inputStream.getReader();
      while (true) {
        const {value, done} = await reader.read();
        if (value) {
          log.textContent += value;
          str_out += value;
          data_lines += value;
        }
        if (done) {
          console.log('[readLoop] DONE', done);
          reader.releaseLock();
          break;
        }
        if (port_open != 1) {
          reader.releaseLock();
          //  curr_port.close();
          //    curr_port = null;
          // log.innerHTML += '\nInitiating close! \n';
          break;
        }
        // Split the buffer by newline characters to process complete lines
        let lines = data_lines.split('\n');

        // The last item in the array may be an incomplete line, so keep it in
        // the buffer
        data_lines = lines.pop();
        if (NMEA.length >= 500) {
          for (i = 500 - lines.length; NMEA.length >= 500 - lines.length; i++) {
            option_selected = 'Transmit_Live_reduce';
            NMEA.shift();
            send_AJAX('');
            // localStorage.setItem(
            //     'NMEA_data', JSON.stringify(NMEA));  // Populate the array
            //  removeElement();
          }
        }
        for (i = 0; i < lines.length; i++) {
          NMEA.push(lines[i]);
          option_selected = 'Transmit_Live_add';
          send_AJAX(lines[i]);
          // localStorage.setItem(
          //     'NMEA_data', JSON.stringify(NMEA));  // Populate the array
          //  addElement(lines[i]);
        }
      }
    } catch (error) {
      log.innerHTML = error + '-connectSerial';
    } finally {
      reader.realeaseLock();
    }
  }
}

async function record() {
  const log = document.getElementById('TextAreaForTransmit');
  if (port_open == 0) {
    log.innerHTML = '\nNo port Selected!\n';
    return;
  } else {
    try {
      const decoder = new TextDecoderStream();
      option_selected = 'Record';
      readableStreamClosed = curr_port.readable.pipeTo(decoder.writable);

      const inputStream = decoder.readable;
      reader = null;
      reader = inputStream.getReader();
      while (true) {
        const {value, done} = await reader.read();
        if (value) {
          log.textContent += value;
          str_out += value;
        }
        if (done) {
          console.log('[readLoop] DONE', done);
          reader.releaseLock();
          break;
        }
        if (port_open != 1) {
          reader.releaseLock();
          //  curr_port.close();
          //    curr_port = null;
          // log.innerHTML += '\nInitiating close! \n';
          break;
        }
      }
    } catch (error) {
      log.innerHTML = error + '-connectSerial';
    } finally {
      reader.realeaseLock();
    }
  }
}

close_record_transmit();

async function transmitrecord() {
  const fileContentElement = document.getElementById('TextAreaForTransmit');
  let data_lines_record;
  record_flag = 1;
  try {
    option_selected = 'TransmitRecord';
    const response = await fetch(('/static/recorded_data_file.txt'));
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    // Create a reader to read the response as a stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let {value: chunk, done} = await reader.read();
    let buffer = '';

    while (!done) {
      buffer += decoder.decode(chunk, {stream: true});
      let lines = buffer.split('\r\n');  // Split buffer by newlines
      buffer = lines.pop();  // Save the last incomplete line to buffer
      alert(lines.length);
      for (const line of lines) {
        fileContentElement.textContent += `${line}\n`;
        if (NMEA.length == 500) {
          NMEA.shift();
          option_selected = 'TransmitRecord_remove';
          send_AJAX('');
          // removeElement();
        }
        NMEA.push(line);
        option_selected = 'TransmitRecord_add';
        send_AJAX(line);
        // localStorage.setItem(
        //     'NMEA_data', JSON.stringify(NMEA));  // Populate the array
        //  addElement(line);
        //   myNMEAObject.set_NMEA(NMEA);
        await delay(100);  // 0.1 second delay (100 milliseconds)
        // Optionally process each line as needed
        console.log(`Read line: ${line}`);
        if (record_flag == 0) {
          option_selected == 'close';
          send_AJAX('');
          break;
        }
      }

      // Read the next chunk
      ({value: chunk, done} = await reader.read());
    }

    // Process any remaining line in the buffer
    if (buffer.length > 0) {
      fileContentElement.textContent += `${buffer}\n`;
      console.log(`Last line: ${buffer}`);
    }
    // Split the buffer by newline characters to process complete lines

    /*let lines = data_lines_record.split('\n');
    log.innerHTML = lines.length + '\n';
    log.innerHTML += data_lines_record;
    // The last item in the array may be an incomplete line, so keep it in
    // the buffer
    data_lines_record = lines.pop();
    if (NMEA.length >= 500) {
      for (i = 500 - lines.length; NMEA.length >= 500 - lines.length; i++) {
        NMEA.shift();
      }
    }
    for (i = 0; i < lines.length; i++) {
      NMEA.push(lines[i]);
    }
    //}*/
  } catch (error) {
    log.innerHTML = error + '-connectSerial';
  } finally {
    reader.realeaseLock();
  }
}
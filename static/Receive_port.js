let curr_port;
let writer;
let writableStreamClosed;
let writepromise;
var port_open = 0;
let option_selected = '';
let NMEA = [];
let data_lines = '';
let data_transmit = 0;
// let curr_index = 0;
// let end_index = 0;
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function open_port() {
  const log = document.getElementById('TextAreaForReceive');
  try {
    curr_port = await navigator.serial.requestPort();
    await curr_port.open({baudRate: 9600});
    port_open = 1;
  } catch (error) {
    log.innerHTML = error + '-open_port';
  }
}

async function close_port_receive() {
  const log = document.getElementById('TextAreaForRecieve');
  port_open = 0;
  try {
    // writer.releaseLock();
    //  await writableStreamClosed.catch(() => {/* Ignore the error */});
    writepromise = curr_port.close();
    curr_port = null;
    writer = null;
    writableStreamClosed = null;
  } catch (error) {
    log.innerHTML = error + '-closeport';
  }
}
async function disconnectSerial_receive() {
  port_open = 0;
}

function populate_array() {
  // Fetch data from the Django view
  fetch('/receive/get-data/')
      .then(response => response.json())
      .then(data => {
        data.data.forEach(item => {
          NMEA.push(item);
        });
      })
      .catch(error => console.error('Error fetching data:', error));
}
async function connectSerial_receive() {
  const log = document.getElementById('TextAreaForRecieve');
  // alert('HERE in connect serial recieve!');
  //  let NMEA = myNMEAObject.get_NMEA();
  let NMEA_user = [];
  let i;
  // let myArray = JSON.parse(localStorage.getItem('NMEA_data'));
  populate_array();
  for (i = 0; i < NMEA.length; i++) {
    NMEA_user.push(NMEA[i]);
  }
  let len_NMEA = NMEA_user.length;
  if (port_open == 0) {
    log.innerHTML = '\nNo port Selected!\n';
    return;
  } else {
    try {
      // writableStreamClosed = curr_port.readable.pipeTo(encoder.writable);
      // const outputStream = encoder.writable;
      writer = null;
      writer = curr_port.writable.getWriter();
      const encoder = new TextEncoder();
      while (port_open == 1) {
        const message = NMEA_user.shift();
        log.innerHTML += message;
        await writer.write(encoder.encode(message));
        await delay(100);  // 0.1 second delay
        // NMEA = myNMEAObject.get_NMEA();
        // myArray = JSON.parse(localStorage.getItem('NMEA_data'));
        populate_array();
        if (len_NMEA != NMEA.length) {
          while (len_NMEA != NMEA.length) {
            NMEA_user.push(NMEA[len_NMEA]);
            len_NMEA = len_NMEA + 1;
          }
        } else if (len_NMEA == 500) {
          if (NMEA_user.length == 0 ||
              NMEA[499] != NMEA_user[NMEA_user.length - 1]) {
            NMEA_user.append(NMEA[len_NMEA - 1]);
          }
          if (port_open != 1) {
            ;
            writer.releaseLock();
            //  curr_port.close();
            //    curr_port = null;
            // log.innerHTML += '\nInitiating close! \n';
            break;
          }
        }
      }
      // writer.releaseLock();
    } catch (error) {
      log.innerHTML = error + '-connectSerial';
    } finally {
      writer.releaseLock();
    }
  }
}
from django.shortcuts import render
import serial.tools.list_ports
import serial
import time
#
from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from .models import TaskQueue
import json
#from queue import Queue
NMEA = []
receive = False
stop_transmit = False
stop_receive = False
transmit = False
#def get_availableports():
#    myports = serial.tools.list_ports.comports()
#    availableports = []
#    for port, desc, hwid in sorted(myports):
#        print("{}: {} [{}]".format(port, desc, hwid))
#        availableports.append(port)
#    return availableports
# Create your views here.



def get_data(request):
    tasks = TaskQueue.objects.all().order_by('created_at')
    data = list(tasks.values_list('task', flat=True))
    print(len(data))
    return JsonResponse({'data': data})

@csrf_exempt
def add_task(request):
    if request.method == 'POST':
        task = request.POST.get('data')
        if(task == ""):
            print("I am here")
        else:
            TaskQueue.objects.create(task=task)
        return JsonResponse({'status': 'Task added'})

@csrf_exempt
def remove_task(request):
    if request.method == 'POST':
        TaskQueue.objects.all().order_by('created_at').first().delete()
        return JsonResponse({'status': 'Task removed'})

def index(request):
    return render(request, 'main.html')

def receive_transmit(request):
    if request.method == 'POST':
        transmit_value = request.POST.get('transmit')
        receive_value = request.POST.get('receive')
        print(transmit_value)
        print(receive_value)
        if(transmit_value == "transmit_selected"):
            return render(request, 'transmit.html')
        elif(receive_value == "receive_selected"):
            return render(request, 'receive.html')
        else:
            return render(request, 'main.html')

def read_port(request):
    if request.method == 'POST':
        select_value = request.POST.get('ports_r') 
        print(select_value)
        global stop_receive
        if(stop_receive == False):
            ser = serial.Serial(select_value, 9600)
        #ser = serial.Serial(select_value, 921600)
        NMEA_user = NMEA.copy()
        len_NMEA = len(NMEA_user)
        # Read line   
        # Read line   
        while stop_receive == False:
            if(len(NMEA_user) != 0):
                #select_value = request.POST.get('ports')
                
                #ser = serial.Serial(select_value, 9600)
                ser.write(bytearray(NMEA_user.pop(0), 'ascii'))
            if(len_NMEA != len(NMEA)):
                while(len_NMEA != len(NMEA)):
                    NMEA_user.append(NMEA[len_NMEA])
                    #print(NMEA_user)
                    len_NMEA= len_NMEA+1
            elif(len_NMEA == 500):
                if(len(NMEA_user) == 0 or NMEA[499] != NMEA_user[len(NMEA_user)-1]):
                    NMEA_user.append(NMEA[len_NMEA-1])
                #while(len_NMEA!=len(NMEA)):
            if(stop_receive):
                ser.close()
        #ser.close()
        stop_receive = False
        return render(request, 'receive.html')
    else:         
        return render(request, 'receive.html')
    
@csrf_exempt
def transmit_port(request):
    if request.method == 'POST':    
        global transmit    
        #select_value = request.POST.get('ports_t') 
        #global stop_transmit
        #if(stop_transmit == False):
        #    ser = serial.Serial(select_value, 9600)
        ## Read line   
        #while stop_transmit == False:
        #    #ser = serial.Serial("COM28", 9600)
        #    bs = ser.readline().decode("utf-8")
        #    receive = True
        #    if(len(NMEA) == 500):
        #        NMEA.pop(0)
        #    NMEA.append(bs)
        #    print(select_value)
        #    if(bs[1:6] == "GPTXT"):
        #        receive = False
        #    if(stop_transmit):
        #        ser.close()
        #        break  
            #print(len(NMEA))
            #print(bs)
            #while True:
            #    bs = ser.readline().decode("utf-8")
                #print(bs)
            #    NMEA.append(bs)
            #    if(bs[1:6] == "GPTXT"):
            #        break 
        #ser.close()
        #stop_transmit = False
        #availableports = get_availableports()
        #return HttpResponseRedirect('transmit.html', {'my_ports': availableports})
        #return render(request, 'transmit.html', {'my_ports': availableports})
        reason = request.POST.get('reason')
        print(reason)
        if(reason == 'Record'):
            data = request.POST.get('data')  # Get the 'name' parameter from the request
            # Call the Python function or perform some operation
            print(data)
            f = open("./serial_UART_app/static/recorded_data_file.txt", "w")
            f.write(data)
            f.close()
            TaskQueue.objects.all().delete()
            result =  "All Done!"
            return JsonResponse({'result': result})
        elif(reason == 'Transmit_Live_reduce'):            
            result = remove_task(request)
            print(result)
            result =  "All Done!"
            return JsonResponse({'result': result})
        elif(reason == 'Transmit_Live_add'):
            if(transmit == False):
                TaskQueue.objects.all().delete()
                transmit = True       
            result = add_task(request)
            print(result)
            result =  "All Done!"
            return JsonResponse({'result': result})
        elif(reason == 'TransmitRecord_remove'):            
            result = remove_task(request)
            print(result)
            result =  "All Done!"
            return JsonResponse({'result': result})
        elif(reason == 'TransmitRecord_add'):  
            if(transmit == False):
                TaskQueue.objects.all().delete()
                transmit = True            
            result = add_task(request)
            print(result)
            result =  "All Done!"
            return JsonResponse({'result': result})
        elif(reason == 'close'):            
            transmit = False
            result =  "All Done!"
            return JsonResponse({'result': result})
        return JsonResponse({'error': 'Invalid request'}, status=400)
    else: 
        return render(request, 'transmit.html')
    

def record_port(request):
    f = open("recorded_file.txt", "w")
    if request.method == 'POST':
        global stop_transmit
        select_value = request.POST.get('ports_t') 
        print(select_value)
        if(stop_transmit == False):
            ser = serial.Serial(select_value, 9600)
        # Read line   
        while stop_transmit == False:
            #ser = serial.Serial("COM28", 9600)
            bs = ser.readline().decode("utf-8")
            f.write(bs)
            print(select_value)
            if(stop_transmit):
                f.close()
                ser.close()
                break            
        
        stop_transmit = False
        request.method = 'GET'
        return render(request, 'transmit.html')
    else: 
        return render(request, 'transmit.html')


def transmit_record_port(request):
    f = open("recorded_file.txt", "r")
    global stop_transmit
    if request.method == 'POST':
        # Read line   
        while stop_transmit == False:
            #ser = serial.Serial("COM28", 9600)
            bs = f.readline()
            if(bs != '\n'):
                print(bs)
                if(len(NMEA) == 500):
                    NMEA.pop(0)
                NMEA.append(bs)
                time.sleep(0.1)
            if(stop_transmit):
                f.close()
                break  
        f.close()
        stop_transmit = False
        return render(request, 'transmit.html')
    else: 
        return render(request, 'transmit.html')
    
def stop_t(request):
    if request.method == 'POST':
        # Read line   
        global stop_transmit
        print("I am here")
        stop_transmit = True
        return render(request, 'transmit.html')

    #else: 
    #    availableports = get_availableports()
    #    return render(request, 'transmit.html', {'my_ports': availableports})

def stop_r(request):
    if request.method == 'POST':
        # Read line   
        global stop_receive
        print("I am here")
        stop_receive = True
        return render(request, 'receive.html')
    

def storefile(request):
    # Check if the request is an AJAX request and is of GET or POST type
    if request.method == 'GET':
        data = request.GET.get('data')  # Get the 'name' parameter from the request
        # Call the Python function or perform some operation
        f = open("recorded_file_test.txt", "w")
        f.write(data)
        print("Here")
        result =  "All Done!"
        return JsonResponse({'result': result})
    return JsonResponse({'error': 'Invalid request'}, status=400)

#def storefile(data):
    # Your Python function logic here

from django.urls import path

from . import views

urlpatterns = [
    path("", views.index, name="index"),
    path("", views.receive_transmit, name="receive_transmit"),
    path("receive", views.read_port, name="read_port"),
    path('receive/get-data/', views.get_data, name='get_data'),
    path("transmit", views.transmit_port, name="transmit_port"),
]
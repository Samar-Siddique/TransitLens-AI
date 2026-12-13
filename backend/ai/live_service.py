"""Independent, on-demand HSL vehicle position snapshot."""

import json
import math
import threading
import time


def get_live_snapshot():
    import paho.mqtt.client as mqtt

    vehicles = {}
    lock = threading.Lock()
    subscribed = threading.Event()
    received = threading.Event()
    modes = {m.lower(): m for m in ('Bus', 'Tram', 'Train', 'Metro', 'Ferry')}
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, transport='websockets')
    client.ws_set_options(path='/')
    client.tls_set()

    def on_connect(client, userdata, flags, reason_code, properties):
        if reason_code == 0:
            client.subscribe('/hfp/v2/journey/ongoing/vp/#')

    def on_subscribe(client, userdata, mid, reason_codes, properties):
        if reason_codes and all(not code.is_failure for code in reason_codes):
            subscribed.set()

    def on_message(client, userdata, message):
        try:
            position = json.loads(message.payload)['VP']
            timestamp = float(position['tsi'])
            lat, lon = float(position['lat']), float(position['long'])
            if not (math.isfinite(timestamp) and abs(time.time() - timestamp) <= 60
                    and abs(lat) <= 90 and abs(lon) <= 180):
                return
            if position.get('oper') is None or position.get('veh') is None:
                return
            mode = modes.get(message.topic.split('/')[6].lower(), 'Other')
            identity = (position['oper'], position['veh'])
            with lock:
                previous = vehicles.get(identity)
                if previous is None or previous['timestamp'] <= timestamp:
                    vehicles[identity] = {
                        'mode': mode,
                        'route': str(position.get('desi') or position.get('route') or 'Unknown'),
                        'timestamp': timestamp,
                    }
            received.set()
        except (ValueError, KeyError, TypeError, IndexError):
            return

    client.on_connect = on_connect
    client.on_subscribe = on_subscribe
    client.on_message = on_message
    client.connect_async('mqtt.hsl.fi', 443, keepalive=30)
    client.loop_start()
    try:
        if not subscribed.wait(10):
            raise TimeoutError('HSL live feed subscription timed out.')
        if not received.wait(10):
            raise TimeoutError('No fresh HSL vehicle positions received.')
        time.sleep(5)
        with lock:
            return [v for v in vehicles.values() if abs(time.time() - v['timestamp']) <= 60]
    finally:
        client.disconnect()
        client.loop_stop()

import json
from urllib.request import urlopen
base='http://127.0.0.1:8000/api/'
for endpoint in ['health','filters','overview','transport-modes','daily-activity','heatmap','hourly-patterns','routes','stops','durations','headways','scatter','treemap','correlation','overview?mode=Metro']:
    with urlopen(base+endpoint,timeout=120) as r:
        data=json.load(r)
    if endpoint=='health': assert data['status']=='ready',data
    if endpoint=='overview': assert data['total_journeys']==1227564,data
    if endpoint=='overview?mode=Metro': assert data['total_journeys']==31770,data
    print('PASS',endpoint, len(data) if isinstance(data,list) else '')

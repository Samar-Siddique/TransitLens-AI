"""Historical HSL boarding statistics, independent of GTFS filters."""
import csv
from fastapi import APIRouter, HTTPException
from ..config import DATA

router = APIRouter(prefix='/api/passengers', tags=['passengers'])


@router.get('/boardings')
def boardings():
    path = DATA / 'passenger_boardings.csv'
    if not path.is_file():
        raise HTTPException(503, 'Passenger dataset is missing.')
    with path.open(encoding='utf-8', newline='') as file:
        return [dict(row, year=int(row['year']), boardings=int(row['boardings']))
                for row in csv.DictReader(file)]

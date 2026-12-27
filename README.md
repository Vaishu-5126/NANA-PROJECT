# NANA: Smart Emergency Room Management System

A Flask prototype that helps an emergency room prioritise patients and prepare for incoming ambulances.

> **Demo only.** All patient, bed and hospital data is simulated. The triage scores and survival estimates are hand-written rules that have not been medically validated. Do not use this for real clinical decisions.

## Why I built it
My grandmother waited 4 hours in the ER and nobody came to tell us anything.

## Features
- **Rule-based triage:** scores patients from age, vital signs and complaint, then ranks them as critical, urgent, moderate or stable
- **Priority queue:** waiting patients are ordered by score, with estimated wait times
- **Ambulance pre-arrival:** ranks 5 sample hospitals by distance, specialty and free beds, then reserves a bed and doctor
- **Bed management:** tracks 42 beds across 6 wards
- **Medication alerts:** flags doses that are due or overdue
- **Live simulation:** vital signs change in a background thread and patients are re-scored

## Tech stack
Python, Flask, HTML, CSS. Data is held in memory and resets on restart.

## Run it
```bash
pip install -r requirements.txt
python app.py
```
Then open http://localhost:5000

| Page | Route |
|---|---|
| Home | `/` |
| ER dashboard | `/dashboard` |
| Paramedic form | `/ambulance` |

## Limitations and next steps
- Add a database and user login
- Validate form input
- Turn off Flask debug mode before deploying
- Replace random bed counts for hospitals with real data

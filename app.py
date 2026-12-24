"""Gunicorn entry for the existing Novel Prep service.

Use the last public version if the private edition or the disk is unavailable.
The existing site and its database stay in place. No student data is in Git.
"""
import os
import sys
import logging
from pathlib import Path

def start():
    if os.environ.get('NP_KEEP_PREVIOUS_EDITION')=='1':
        import last_campus
        return last_campus,None
    try:
        import np_edition
        import np_release_storage
        tmp,site,edition=np_edition.mount()
        if os.environ.get('RENDER','').lower() in ('true','1','yes'):
            # These SAT releases share a schema. Keep the original restore point.
            schema_baseline='units-1221-a' if edition in ('units-1221-b','units-1221-c','units-1222-a','units-1222-b','units-1223-b','units-1223-c','units-1223-d','units-1223-e','units-1223-f','units-1223-g','units-1223-h','units-1223-i','units-1223-j','units-1223-k','units-1223-l') else edition
            np_release_storage.checkpoint(os.environ.get('DB_PATH','').strip() or '/var/data/sat.db',schema_baseline)
    except Exception as problem:
        logging.error("Course upgrade not activated (%s). Serving last edition.",type(problem).__name__)
        import last_campus
        return last_campus,None
    sys.path.insert(0,str(site))
    os.environ['NP_CAMPUS_UNITS']='1'
    import campus_application
    campus_application.app.extensions['np_release_root']=tmp
    with campus_application.app.app_context():
        campus_application.init_db()
        if os.environ.get('RENDER','').lower() in ('true','1','yes'):
            try:
                from teaching_lab.adaptive import hosted_trial
                hosted_trial.install(campus_application,np_release_storage.directory())
            except Exception as problem:
                campus_application.app.extensions.pop('np_unit_trial',None)
                logging.error('Practice coach offline (%s). Local guidance only.',type(problem).__name__)
    return campus_application,edition

school,edition=start()
app=school.app

if edition:
    from flask import jsonify
    @app.get('/health/release')
    def release_readiness():
        response=jsonify(edition=edition,units=4)
        response.headers['Cache-Control']='no-store'
        return response

def __getattr__(name):
    # Existing modules use "import app" to find the shared Flask handlers.
    return getattr(school,name)

import json, sqlite3, math
from pathlib import Path
from flask import Flask, request, jsonify, g

app=Flask(__name__,static_folder='dist',static_url_path='')
app.config.update(DATABASE='velocity.sqlite', MAX_CONTENT_LENGTH=16384)
tracks=list(json.loads((Path(__file__).parent/'public/world.json').read_text())['tracks'])

def db():
    if 'db' not in g:
        g.db=sqlite3.connect(app.config['DATABASE'])
        g.db.row_factory=sqlite3.Row
        g.db.executescript("""
        CREATE TABLE IF NOT EXISTS races(id INTEGER PRIMARY KEY, track TEXT, mode TEXT,
            rank INTEGER, best REAL, total REAL, laps INTEGER);
        CREATE TABLE IF NOT EXISTS prefs(id INTEGER PRIMARY KEY, data TEXT);
        CREATE TABLE IF NOT EXISTS cup(id INTEGER PRIMARY KEY, stage INTEGER, points INTEGER);
        INSERT OR IGNORE INTO cup VALUES(1,0,0);
        """)
    return g.db

@app.teardown_appcontext
def close(error):
    if 'db' in g:
        g.db.close()

@app.get('/')
def home():
    return app.send_static_file('index.html')

@app.get('/api/state')
def state():
    con=db()
    settings=con.execute('SELECT data FROM prefs WHERE id=1').fetchone()
    return jsonify(settings=json.loads(settings[0]) if settings else {},
        cup=dict(con.execute('SELECT stage,points FROM cup').fetchone()),
        stats=dict(con.execute('SELECT count(*) races,count(case when rank=1 and mode!="Time Trial" then 1 end) wins,min(best) best FROM races').fetchone()),
        board=[dict(row) for row in con.execute('SELECT * FROM races WHERE track=? ORDER BY best LIMIT 10',(request.args.get('track',tracks[0]),))])

@app.put('/api/settings')
def settings():
    data=request.get_json()
    if not isinstance(data,dict) or any(type(v) not in (str,int,float,bool) or (type(v) is float and not math.isfinite(v)) for v in data.values()): return {},400
    with db() as con:
        con.execute('REPLACE INTO prefs VALUES(1,?)',(json.dumps(data),))
    return {},200

@app.post('/api/results')
def result():
    r=request.get_json()
    if not isinstance(r,dict) or r.get('track') not in tracks or r.get('mode') not in ['Quick Race','Time Trial','Championship']:
        return {},400
    if not all(type(r.get(k)) in (float,int) and 0<r[k]<1e7 for k in ['rank','best','total','laps']):
        return {},400
    if type(r['rank']) is not int or type(r['laps']) is not int: return {},400
    if r['rank'] not in range(1,12) or r['laps'] not in range(1,6) or r['best']>r['total']: return {},400
    with db() as con:
        con.execute('BEGIN IMMEDIATE')
        if r['mode']=='Championship':
            stage,pts=con.execute('SELECT stage,points FROM cup').fetchone()
            if stage==3: stage,pts=0,0
            if tracks[stage]!=r['track']: return {},409
            con.execute('UPDATE cup SET stage=?,points=?',(stage+1,pts+[25,18,15,12,10,8,6,4,2,1,0][int(r['rank'])-1]))
        con.execute('INSERT INTO races(track,mode,rank,best,total,laps) VALUES(:track,:mode,:rank,:best,:total,:laps)',r)
    return {},201

if __name__=='__main__':
    app.run(host='127.0.0.1',port=5000)

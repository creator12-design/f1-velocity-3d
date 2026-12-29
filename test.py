import unittest
from app import app,tracks

class Test(unittest.TestCase):
    def test_api(self):
        app.config['DATABASE']=':memory:'
        with app.app_context():
            c=app.test_client()
            self.assertEqual(c.post('/api/results',json={}).status_code,400)
            self.assertEqual(c.put('/api/settings',json={'color':{}}).status_code,400)
            self.assertEqual(c.post('/api/results',json=dict(track=tracks[0],mode='Time Trial',rank=1.5,laps=1,total=90,best=90)).status_code,400)
            c.put('/api/settings',json={'color':'red'})
            for track in tracks:
                r=c.post('/api/results',json=dict(track=track,mode='Championship',rank=2,laps=2,total=92,best=44))
                self.assertEqual(r.status_code,201)
            data=c.get('/api/state').json
            self.assertEqual(data['cup'],dict(stage=3,points=54))
            self.assertEqual(data['settings']['color'],'red')
            self.assertEqual(data['board'][0]['best'],44)
            for rank,status in [(11,201),(12,400)]:
                result=c.post('/api/results',json=dict(track=tracks[0],mode='Championship',rank=rank,laps=1,total=90,best=90))
                self.assertEqual(result.status_code,status)
if __name__=='__main__': unittest.main()

"""Check the materialized file against the supplied oracle, not just the generator."""
from math import isclose, isfinite
from pathlib import Path
from unittest import TestCase, main
import json
from r290 import ROOT, TARGET, FACTS, generate

DATA=json.loads(TARGET.read_text())
GRID={(c['air'],c['flow']):c for c in DATA['cycles']}
DOME={t:(p,hf,hg) for p,t,hf,hg in DATA['chart']['dome']}
PRESSURE={-20:2.45,-10:3.45,-5:4.06,0:4.74,35:12.18,40:13.69,45:15.34,
          50:17.13,55:19.07,60:21.17}
CYCLES={
    (0,40):(4.74,13.69,59.2,4.91,7.83),
    (-5,40):(4.06,13.69,61.6,4.34,6.96),
    (-10,40):(3.45,13.69,64.1,3.88,6.26),
    (-10,60):(3.45,21.17,87.5,2.71,4.76),
    (-20,60):(2.45,21.17,92.7,2.35,4.16)
}
REFERENCE={7:4.94,2:4.10}


def oracles():
    for t,p in PRESSURE.items():yield f'psat {t} °C',p,DOME[t][0]
    for k,target in [('T',96.74),('p',42.51)]:
        yield 'critical '+k,target,DATA['chart']['critical'][k]
    for (te,tc),expected in CYCLES.items():
        row=GRID[te+7,tc-5]
        a,b=row['states'][:2]
        actual=(a['p'],b['p'],b['T'],row['cop'],row['carnot'])
        for key,x,y in zip(('low','high','discharge','COP','Carnot'),expected,actual,strict=True):
            yield f'{te}/{tc} {key}',x,y


def score(name,expected,value):
    return dict(name=name,reference=expected,model=value,deltaPct=round((value/expected-1)*100,5))


class R290Tests(TestCase):
    def test_file_up_to_date(self):
        self.assertTrue(DATA==generate(),'Regenerate the R290 asset using the pinned property library')

    def test_reference_values(self):
        self.assertEqual(len(list(oracles())),37)
        for key,expected,actual in oracles():
            with self.subTest(key=key):
                self.assertLessEqual(abs(actual/expected-1),.01,(key,expected,actual))

    def test_manual(self):
        for t,expected in REFERENCE.items():
            self.assertEqual(FACTS['heating'][f'A{t}W35']['cop'],expected)
            self.assertLessEqual(abs(GRID[t,35]['cop']/expected-1),.10)

    def test_diagram(self):
        previous=0
        for p,t,hf,hg in DATA['chart']['dome']:
            self.assertLess(previous,p)
            self.assertLessEqual(hf,hg)
            previous=p
        self.assertEqual(hf,hg)
        for iso in DATA['chart']['isotherms']:
            curve=iso['points']
            self.assertGreater(len(curve),30)
            self.assertTrue(all(isfinite(h) and p>0 for h,p in curve))
            self.assertTrue(all(a[1]<=b[1] for a,b in zip(curve,curve[1:])))
            if iso['T'] in DOME:
                p,hf,hg=DOME[iso['T']]
                self.assertIn([hg,p],curve)
                self.assertIn([hf,p],curve)

    def test_first_and_second_laws(self):
        self.assertEqual(set(GRID),{(t,w) for t in range(-20,16) for w in [35,45,55]})
        self.assertEqual(len(DATA['cycles']),108)
        for (t,w),r in GRID.items():
            with self.subTest(air=t,flow=w):
                a,b,c,d=r['states']
                self.assertEqual([v['phase'] for v in (a,b,c,d)],['Gas','Gas','flüssig','Nassdampf'])
                self.assertTrue(all(v['x'] is None for v in (a,b,c)) and 0<d['x']<1)
                self.assertEqual((a['T'],c['T'],d['T']),(t-2,w+2,t-7))
                self.assertEqual(r['cond'],w+5)
                self.assertLess(a['p'],b['p'])
                self.assertLess(b['p'],FACTS['refrigerant']['maxBar'])
                self.assertGreater(b['s'],a['s'])
                self.assertGreater(d['s'],c['s'])
                self.assertEqual((a['p'],b['p'],c['h']),(d['p'],c['p'],d['h']))
                self.assertTrue(1<r['cop']<r['carnot'])
                self.assertAlmostEqual(r['cop'],(b['h']-c['h'])/(b['h']-a['h']),places=5)
                bal=r['balance']
                self.assertEqual(bal['powerKW'],1)
                self.assertAlmostEqual(bal['ambientKW']+bal['powerKW'],bal['heatingKW'],places=6)
                self.assertAlmostEqual(bal['massFlowGs']*(a['h']-d['h'])/1000,bal['ambientKW'],places=5)
                air=bal['air']
                self.assertGreater(air['dropK'],0)
                self.assertLess(air['dropK'],t-d['T'])
                self.assertAlmostEqual(air['dropK']*air['rhoKgM3']*air['cpJkgK']*2300/3600/1000,
                                       bal['ambientKW'],places=5)
                if (t-1,w) in GRID:self.assertGreater(r['cop'],GRID[t-1,w]['cop'])
                if (t,w-10) in GRID:self.assertLess(r['cop'],GRID[t,w-10]['cop'])

    def test_process_curves(self):
        for r in GRID.values():
            a,b,c,d=r['states']
            evap,compression,condense,valve=r['traces']
            self.assertTrue(all(p==a['p'] for p,t,h,x in evap))
            self.assertTrue(all(p==c['p'] for p,t,h,x in condense))
            self.assertEqual(evap[-1][-1],1)
            self.assertEqual([x[-1] for x in condense[-2:]],[1,0])
            self.assertTrue(all(c['h']<h<b['h'] for p,t,h,x in condense))
            self.assertTrue(all(a['p']<p<b['p'] and a['h']<h<b['h'] and x is None
                                for p,t,h,x in compression))
            self.assertTrue(all(isclose(h,c['h'],abs_tol=.000002) and a['p']<p<b['p'] for p,t,h,x in valve))
            self.assertTrue(all(y[0]>z[0] and y[-1]<z[-1] for y,z in zip(valve,valve[1:])))


if __name__=='__main__':
    result=main(exit=False).result
    if not result.wasSuccessful():raise SystemExit(1)
    report=dict(source=DATA['source'],grid=len(GRID),oracles=[score(*row) for row in oracles()],
                manual=[score(f'A{t}/W35',cop,GRID[t,35]['cop']) for t,cop in REFERENCE.items()])
    (ROOT/'docs/qa/r290.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print('Worst oracle error',max(abs(q['deltaPct']) for q in report['oracles']),'%')
    print(report['manual'])

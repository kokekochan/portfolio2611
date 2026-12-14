"""Generate the R290 p-h chart and cycle table. CoolProp is a build tool only."""
from functools import lru_cache
import json
from math import exp, log
from pathlib import Path
import CoolProp as CP

ROOT = Path(__file__).resolve().parents[2]
FACTS = json.loads((ROOT/'docs/reference/geraet.json').read_text())
TARGET = ROOT/'assets/data/r290.json'
assert tuple(map(int,CP.__version__.split('.')[:3])) >= (8,1,0)
K = 273.15
REF = CP.AbstractState('HEOS','Propane')
AIR = CP.AbstractState('HEOS','Air')
PARAMS = dict(evaporatorApproachK=7, condenserApproachK=5, superheatK=5,
              subcoolingK=3, isentropicEfficiency=.70, waterSpreadK=5,
              airPressurePa=101325, airVolumeM3h=FACTS['general']['maxAirM3h'])
FLOWS = (35,45,55)
TEMPS = tuple(range(-20,16))


def read(quality=None):
    """SI internally, publish bar absolute, °C, kJ/kg and kJ/(kg K)."""
    q = REF.Q() if quality is None else quality
    return dict(p=REF.p()/1e5, T=REF.T()-K, h=REF.hmass()/1000, s=REF.smass()/1000,
                x=q if 0 <= q <= 1 else None)


@lru_cache(maxsize=None)
def sat(t,q=0):
    REF.update(CP.QT_INPUTS,q,t+K)
    return read(q)


def ph(p,h):
    REF.update(CP.HmassP_INPUTS,h*1000,p*1e5)
    return read()


def pt(p,t):
    REF.update(CP.PT_INPUTS,p*1e5,t+K)
    return read()


def critical():
    REF.update(CP.DmassT_INPUTS,REF.rhomass_critical(),REF.T_critical())
    return read()


def compression(a,p):
    REF.update(CP.PSmass_INPUTS,p*1e5,a['s']*1000)
    h2s=REF.hmass()/1000
    return ph(p,a['h']+(h2s-a['h'])/PARAMS['isentropicEfficiency'])


def crossing(te,tc,h):
    """Saturated-liquid end of the isenthalpic expansion. Solve h_f(T) = h_3."""
    lo,hi=te,tc
    for _ in range(38):
        mid=(lo+hi)/2
        if sat(mid)['h']>h:hi=mid
        else:lo=mid
    return sat((lo+hi)/2)


def logrange(start,end,steps):
    return [exp(log(start)+i/steps*log(end/start)) for i in range(steps+1)]


def drop(air,q_evap_kw):
    """Illustrative dry, sensible-only heat balance at published maximum airflow."""
    AIR.update(CP.PT_INPUTS,PARAMS['airPressurePa'],air+K)
    rho,cp=AIR.rhomass(),AIR.cpmass()
    v=PARAMS['airVolumeM3h']/3600
    return dict(rhoKgM3=rho,cpJkgK=cp,dropK=q_evap_kw*1000/(rho*cp*v))


def cycle(air,flow):
    te=air-PARAMS['evaporatorApproachK']
    tc=flow+PARAMS['condenserApproachK']
    low,high=sat(te,1),sat(tc)
    pl,pu=low['p'],high['p']
    a=pt(pl,te+PARAMS['superheatK'])
    b=compression(a,pu)
    c=pt(pu,tc-PARAMS['subcoolingK'])
    d=ph(pl,c['h'])
    for state,phase in zip((a,b,c,d),('Gas','Gas','flüssig','Nassdampf')):
        state['phase']=phase
    work=b['h']-a['h']
    heat=b['h']-c['h']
    gain=a['h']-d['h']
    cop=heat/work
    # Paths contain intermediate samples only, in the order of the four processes.
    # Pressure is constant on both heat exchangers. Include all phase boundaries.
    dew=sat(tc,1)
    bubble=crossing(te,tc,c['h'])
    paths=[
        [low],
        [compression(a,p) for p in logrange(pl,pu,16)[1:-1]],
        [ph(pu,b['h']+(dew['h']-b['h'])*i/4) for i in range(1,4)]+[dew,high],
        [bubble]+[ph(p,c['h']) for p in logrange(bubble['p'],pl,16)[1:-1]]
    ]
    # 1 kW compressor input for comparison across the grid. No manufacturer curve.
    balance=dict(powerKW=1,heatingKW=cop,ambientKW=gain/work,
                 massFlowGs=1000/work,air=drop(air,gain/work))
    return dict(air=air,flow=flow,returnC=flow-PARAMS['waterSpreadK'],evap=te,cond=tc,
                cop=cop,carnot=(tc+K)/(tc-te),balance=balance,states=[a,b,c,d],
                traces=[[[s[k] for k in ('p','T','h','x')] for s in path] for path in paths])


def chart():
    # Entire plotted region, plus samples just outside for clipping at the axes.
    crit=critical()
    dome=[]
    for t in [*range(-43,95),94.5,95,95.5,96,96.3,96.5,96.6,96.7,96.73,96.739]:
        l,v=sat(t),sat(t,1)
        dome.append([l['p'],t,l['h'],v['h']])
    dome.append([crit['p'],crit['T'],crit['h'],crit['h']])
    isotherms=[]
    for t in (-20,0,20,40,60,80,100,120):
        if t<crit['T']:
            l,v=sat(t),sat(t,1)
            p0=l['p']
            points=[pt(p,t) for p in logrange(1,p0,32)[:-1]]+[v,l]
            points.extend(pt(p,t) for p in logrange(p0,52,24)[1:])
        else:
            points=[pt(p,t) for p in logrange(1,52,64) if p<30]
            points.extend(pt(30+i*.25,t) for i in range(89))
        isotherms.append(dict(T=t,points=[[s['h'],s['p']] for s in points]))
    return dict(critical=crit,dome=dome,isotherms=isotherms)


def rounded(x):
    if isinstance(x,dict):return {k:rounded(v) for k,v in x.items()}
    if isinstance(x,(tuple,list)):return [rounded(v) for v in x]
    if isinstance(x,float):
        y=round(x,6)
        return int(y) if y.is_integer() else y
    return x


def generate():
    data=dict(schema=1,medium='R290',model='Modell, keine Messung',
        source=f'CoolProp {CP.__version__} · HEOS · Propane',
        units=dict(p='bar(a)',T='°C',h='kJ/kg',s='kJ/(kg K)',x='kg/kg'),
        columns=dict(dome=['p','T','hLiquid','hVapour'],isotherms=['h','p'],traces=['p','T','h','x']),
        parameters=PARAMS,flows=FLOWS,temperatures=TEMPS,chart=chart(),
        cycles=[cycle(t,w) for w in FLOWS for t in TEMPS])
    return rounded(data)


if __name__=='__main__':
    data=generate()
    TARGET.parent.mkdir(parents=True,exist_ok=True)
    TARGET.write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n')
    print(data['source'],len(data['cycles']),'cases,',TARGET.stat().st_size,'bytes')
    for row in data['cycles']:
        if row['air'] in (2,7) and row['flow']==35:
            print(row['air'],row['cop'],row['states'],row['balance']['air'])

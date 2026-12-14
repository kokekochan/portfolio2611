"""Link every packed triangle to its parent via its source centroid. Ranges are half-open."""
import json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

root=Path(__file__).resolve().parents[2]
for lod,level in enumerate(['desktop','mobile']):
    save={}
    folder=root/'_work/v4/pieces'/level
    for source in sorted(folder.glob('*.npz')):
        group=source.stem
        clouds=np.load(source)
        labels=np.concatenate([np.repeat(key,len(points)) for key,points in clouds.items()])
        tree=cKDTree(np.concatenate(list(clouds.values())))
        streams=[]
        for file in sorted(folder.glob(group+'-*.bin')):
            points=np.fromfile(file,dtype='float32').reshape(-1,3)
            distances,match=tree.query(points)
            print(lod,group,len(match),'centroids, max mm',round(max(distances)*1000,4))
            assert distances.max()<.00015
            ids=labels[match]
            ranges={}
            for key in clouds.files:
                mask=ids==key
                # Exact index spans are independent of triangle or vertex reordering.
                ranges[key]=(np.flatnonzero(np.diff(np.r_[False,mask,False]))*3).tolist()
            streams.append(ranges)
        assert all(any(stream[k] for stream in streams) for k in clouds.files)
        save[group]=streams
    assert len(save)==5
    output=root/f'assets/models/pieces-{lod}.json'
    output.write_text(json.dumps(save,separators=(',',':'))+'\n')
    print(output.name,output.stat().st_size)

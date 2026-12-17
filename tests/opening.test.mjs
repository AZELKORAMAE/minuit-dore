import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {createHash} from 'node:crypto';

const src=await readFile('public/opening.js','utf8');
const openingFrames=new Function(src+'\nreturn openingFrames;')();

test('The same letter starts inside the pocket, clears its rim, and lands at its layout coordinates',()=>{
  const pos=frame=>frame.transform.match(/translate3d\(([-.\d]+)(?:px)?,([-.\d]+)px,0\)(?: scale\(([-.\d]+)\))?/).slice(1).map(Number);
  for(const [width,height] of [[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1024,698]]){
    for(const contents of [355,760,1370,4100]){
      const pageWidth=Math.min(645,width-26);
      const envWidth=Math.min(width*(width<height?.76:.47),height*.52,565);
      const paper={width:pageWidth,height:contents,top:Math.max(80,(height-contents)/2),left:(width-pageWidth)/2};
      const env={top:height*.36,width:envWidth,height:envWidth*.6,left:(width-envWidth)/2};
      const {layers,sheet,foldedRatio}=openingFrames(env,paper,height);
      for(const [n,frame] of sheet.entries()){
        const [dx,dy,scale]=pos(frame);
        const sheetTop=paper.top+dy;
        const bottom=sheetTop+contents*scale*foldedRatio;
        const pocketTop=env.top+pos(layers[n])[1];
        assert.equal(frame.offset,layers[n].offset);
        if(n<=2){
          assert.ok(sheetTop>pocketTop);
          assert.ok(bottom<pocketTop+env.height);
          assert.ok(scale*pageWidth<envWidth);
        }
        if(n===3)assert.ok(bottom<pocketTop-20);
        if(n===4){
          assert.deepEqual([dx,dy,scale],[0,0,1]);
          assert.ok(pocketTop-env.height*.7>height);
          assert.match(frame.clipPath,/0px 0px 0px 0px/);
        }
      }
    }
  }
});

test('Each theme has its own pocket, flap and wax seal', async()=>{
  const file=await readFile('public/card.js','utf8');
  const themes=new Function(file+'\nreturn THEMES;')();
  for(const part of ['pocket','lid','seal']){
    const etags=new Set();
    for(const theme of Object.keys(themes)){
      const path='/assets/poste/'+theme+'-'+part+'.webp';
      const data=await readFile('dist'+path);
      assert.equal(data.toString('ascii',8,12),'WEBP');
      etags.add(createHash('sha256').update(data).digest('hex'));
      assert.ok(data.byteLength>1000);
    }
    assert.equal(etags.size,5);
  }
});

/* Coordinates measured on the supplied 1728 × 2048 playmat. */
export const MAT_WIDTH=1728, MAT_HEIGHT=2048;
export const MAT_ZONES={
 top:{front:[[503,626,160,225],[803,626,160,225],[1093,626,160,225]],back:[[640,351,160,224],[966,350,160,224]],commander:[1192,352,160,224],sealed:[426,352,160,224],soul:[1443,187,222,726],deck:[170,480,160,223],grave:[170,198,160,223],banished:[170,760,160,225],mana:[[700,72,160,224],[912,72,161,224]]},
 bottom:{front:[[505,1194,160,224],[793,1194,160,224],[1094,1194,160,224]],back:[[631,1470,160,225],[956,1468,160,226]],commander:[405,1478,160,222],sealed:[1170,1468,160,224],soul:[84,1137,220,728],deck:[1426,1341,160,225],grave:[1426,1622,160,225],banished:[1426,1060,160,225],mana:[[684,1747,160,225],[897,1747,160,225]]},
 breach:[[505,913,160,224],[793,907,160,223],[1094,913,160,224]]
};
export const rectStyle=([x,y,w,h])=>'left:'+x/MAT_WIDTH*100+'%;top:'+y/MAT_HEIGHT*100+'%;width:'+w/MAT_WIDTH*100+'%;height:'+h/MAT_HEIGHT*100+'%';
export function fieldPlacements(viewer){
 const enemy=viewer==='A'?'B':'A',out=[];
 for(const [side,z,reverse] of [[enemy,MAT_ZONES.top,true],[viewer,MAT_ZONES.bottom,false]])for(const [row,ids] of [['front',['FL','FC','FR']],['back',['BL','BR']]])(reverse?[...ids].reverse():ids).forEach((id,i)=>out.push({slot:side+'-'+id,rect:z[row][i]}));
 (viewer==='B'?['X-R','X-C','X-L']:['X-L','X-C','X-R']).forEach((slot,i)=>out.push({slot,rect:MAT_ZONES.breach[i]}));
 return out;
}

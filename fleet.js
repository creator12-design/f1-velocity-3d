// Paint, contrast, straight-line limit (km/h), acceleration, brakes and cornering.
export const fleet=[
 ['Vortex Racing','#ed172e','#fff3dc',349,91,90,91],
 ['Apex Works','#00dcc4','#102434',342,94,94,97],
 ['Solar GP','#ffac11','#191c38',355,89,92,86],
 ['Orion 04','#4245ee','#ff8754',345,96,88,92],
 ['Glacier','#e3eaf4','#107edb',341,91,99,98],
 ['Nightfall','#252737','#cf9b50',354,94,87,88],
 ['Pulse','#f24391','#281446',346,99,90,89],
 ['Verdant','#0b684e','#e8ef55',343,92,97,95],
 ['Ion Sport','#8b42de','#a4faff',352,93,92,90],
 ['Kestrel','#b2ed32','#15353b',339,98,93,99],
 ['Ember','#ff5625','#1a1526',350,94,96,87]
].map(([name,color,trim,speed,accel,brakes,grip],id)=>({name,color,trim,speed,accel,brakes,grip,id}))
export function spec(team,index=0){
 return fleet[((fleet.findIndex(v=>v.color===team)+fleet.length)%fleet.length*(team?1:0)+index)%fleet.length]
}

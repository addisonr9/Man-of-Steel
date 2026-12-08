function newerVersion(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);if(!/^\d+\.\d+(?:\.\d+)?$/.test(a)||!/^\d+\.\d+(?:\.\d+)?$/.test(b))return false;for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false}

function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}

function formatSetTime(sec){sec=Math.max(0,Math.floor(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}

function validRIR(n){return Number.isInteger(n)&&n>=0&&n<=5}

function cleanMeasurements(m){const o={};if(Number.isFinite(m?.weightLb)&&m.weightLb>=30&&m.weightLb<=1000)o.weightLb=m.weightLb;if(Number.isFinite(m?.heightIn)&&m.heightIn>=24&&m.heightIn<=108)o.heightIn=m.heightIn;return o}

function ema(values, period){
  const k=2/(period+1); let out=[]; let prev=values.slice(0,period).reduce((a,b)=>a+b,0)/period;
  for(let i=0;i<period-1;i++) out.push(null);
  out.push(prev);
  for(let i=period;i<values.length;i++){prev=values[i]*k+prev*(1-k);out.push(prev);}
  return out;
}
function rsi(values, period=14){
  let gains=0,losses=0;
  for(let i=1;i<=period;i++){let d=values[i]-values[i-1];gains+=Math.max(d,0);losses+=Math.max(-d,0);}
  let ag=gains/period,al=losses/period;
  for(let i=period+1;i<values.length;i++){let d=values[i]-values[i-1];ag=(ag*(period-1)+Math.max(d,0))/period;al=(al*(period-1)+Math.max(-d,0))/period;}
  return al===0?100:100-(100/(1+ag/al));
}
function demoCloses(){
  let a=[],p=1.0840;
  for(let i=0;i<90;i++){p+=Math.sin(i/5)*0.000035+(i%13<7?0.000012:-0.000009)+(Math.random()-0.5)*0.00008;a.push(p);}
  return a;
}
function analyze(){
 const closes=demoCloses(),e9=ema(closes,9),e21=ema(closes,21),r=rsi(closes),fast=ema(closes,12),slow=ema(closes,26);
 const macd=fast.at(-1)-slow.at(-1), trend=e9.at(-1)>e21.at(-1), score=[];
 score.push({ok:trend,yes:"EMA 9 por encima de EMA 21: sesgo alcista",no:"EMA 9 por debajo de EMA 21: sesgo bajista"});
 score.push({ok:r>50,yes:"RSI por encima de 50: impulso positivo",no:"RSI por debajo de 50: impulso negativo"});
 score.push({ok:macd>0,yes:"MACD positivo: momentum positivo",no:"MACD negativo: momentum negativo"});
 const aligned=score.filter(x=>x.ok===trend).length;
 const direction=trend?"CALL":"PUT";
 const count=score.filter(x=>x.ok).length;
 const signal=count===3?direction:"NO OPERAR";
 document.getElementById("signal").textContent=signal;
 document.getElementById("signal").className=signal==="CALL"?"good":signal==="PUT"?"bad":"warn";
 document.getElementById("confidence").textContent=`${count}/3 condiciones alineadas · No es porcentaje de acierto`;
 document.getElementById("ema9").textContent=e9.at(-1).toFixed(5);
 document.getElementById("ema21").textContent=e21.at(-1).toFixed(5);
 document.getElementById("rsi").textContent=r.toFixed(1);
 document.getElementById("macd").textContent=macd.toFixed(6);
 document.getElementById("reasons").innerHTML=score.map(x=>`<li class="${x.ok?'good':'warn'}">${x.ok?x.yes:x.no}</li>`).join("");
 document.getElementById("mode").textContent=`${document.getElementById("pair").value} · ${document.getElementById("tf").value}s · simulación`;
}
document.getElementById("analyze").addEventListener("click",analyze);

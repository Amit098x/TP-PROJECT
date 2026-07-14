

const CITIES = ["Delhi","Los Angeles","Jakarta","London","Lagos","São Paulo"];
const CITY_BASE_AQI = {"Delhi":210,"Los Angeles":95,"Jakarta":160,"London":58,"Lagos":140,"São Paulo":88};
const CITY_BASE_WQI = {"Delhi":42,"Los Angeles":71,"Jakarta":38,"London":80,"Lagos":45,"São Paulo":63};
const POLLUTANTS = ["PM2.5","PM10","NO2","SO2","CO"];

function seededRandom(seed){
  let s = seed % 2147483647; if (s<=0) s += 2147483646;
  return function(){ s = (s*16807) % 2147483647; return (s-1)/2147483646; };
}
function hashStr(str){ let h=0; for(let i=0;i<str.length;i++){ h=(h*31+str.charCodeAt(i))|0; } return Math.abs(h)||1; }

function genCityDaily(city){
  const rnd = seededRandom(hashStr(city)+7);
  const baseA = CITY_BASE_AQI[city], baseW = CITY_BASE_WQI[city];
  let aqi = baseA, wqi = baseW;
  const days = [];
  for(let i=29;i>=0;i--){
    aqi += (rnd()-0.5)*24; aqi = Math.max(12, Math.min(480, aqi));
    wqi += (rnd()-0.5)*7 - (aqi-baseA)*0.02; wqi = Math.max(5, Math.min(98, wqi));
    days.push({ dayIndex:29-i, aqi:Math.round(aqi), wqi:Math.round(wqi) });
  }
  return days;
}
const CITY_DATA = {}; CITIES.forEach(c=> CITY_DATA[c]=genCityDaily(c));

const POLLUTANT_META = {
  "PM2.5": { unit:'µg/m³', max:250, rush:1.55, night:0.55, noise:0.35 },
  "PM10":  { unit:'µg/m³', max:400, rush:1.30, night:0.70, noise:0.45 },
  "NO2":   { unit:'ppb',   max:150, rush:1.85, night:0.45, noise:0.25 },
  "SO2":   { unit:'ppb',   max:80,  rush:1.10, night:0.90, noise:0.55 },
  "CO":    { unit:'ppm',   max:9,   rush:1.65, night:0.50, noise:0.30 },
};

function genHeat(city, pollutant){
  pollutant = pollutant || 'PM2.5';
  const meta = POLLUTANT_META[pollutant];
  const rnd = seededRandom(hashStr(city+pollutant)+31);
  const cityFactor = CITY_BASE_AQI[city] / 150; // relative pollution level of this city
  const grid = [];
  for(let d=0; d<7; d++){
    const row=[];
    for(let h=0; h<24; h++){
      const rushHour = (h>=7&&h<=10)||(h>=17&&h<=20) ? meta.rush : 1;
      const nightCalm = (h>=1&&h<=4) ? meta.night : 1;
      const noise = 1 + (rnd()-0.5)*meta.noise;
      let v = meta.max * 0.32 * cityFactor * rushHour * nightCalm * noise;
      row.push(Math.round(Math.max(meta.max*0.03, Math.min(meta.max, v)) * 10) / 10);
    }
    grid.push(row);
  }
  return grid;
}

function getVar(name){ return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

function aqiColor(v){
  if(v<=50) return getVar('--good');
  if(v<=100) return getVar('--moderate');
  if(v<=150) return getVar('--usg');
  if(v<=200) return getVar('--unhealthy');
  if(v<=300) return getVar('--very-unhealthy');
  return getVar('--hazardous');
}
function aqiLabel(v){
  if(v<=50) return "GOOD";
  if(v<=100) return "MODERATE";
  if(v<=150) return "UNHEALTHY (SG)";
  if(v<=200) return "UNHEALTHY";
  if(v<=300) return "VERY UNHEALTHY";
  return "HAZARDOUS";
}
function wqiColor(v){
  if(v>=80) return getVar('--good');
  if(v>=60) return getVar('--moderate');
  if(v>=40) return getVar('--usg');
  if(v>=20) return getVar('--unhealthy');
  return getVar('--hazardous');
}
function wqiLabel(v){
  if(v>=80) return "EXCELLENT";
  if(v>=60) return "GOOD";
  if(v>=40) return "FAIR";
  if(v>=20) return "POOR";
  return "VERY POOR";
}

/* ---------------- shared UI bits ---------------- */
function paintGauge(elId, value, max, color, numId, statusId, statusText){
  const gauge = document.getElementById(elId);
  if(!gauge) return;
  const pct = Math.max(0, Math.min(1, value/max));
  const deg = pct*360;
  const old = gauge.querySelector('.ring'); if(old) old.remove();
  const ring = document.createElement('div');
  ring.className='ring';
  ring.style.background = `conic-gradient(${color} ${deg}deg, rgba(255,255,255,0.06) ${deg}deg)`;
  gauge.insertBefore(ring, gauge.firstChild);
  const numEl = document.getElementById(numId), statEl = document.getElementById(statusId);
  if(numEl){ numEl.textContent = Math.round(value); numEl.style.color = color; }
  if(statEl){ statEl.textContent = statusText; statEl.style.color = color; }
}

function stampUpdated(elId){
  const el = document.getElementById(elId);
  if(el) el.textContent = 'SYNCED — ' + new Date().toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
}

function populateCitySelect(selectEl, defaultCity){
  CITIES.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; selectEl.appendChild(o); });
  selectEl.value = defaultCity || CITIES[0];
}

/* mobile nav toggle, shared across pages */
document.addEventListener('DOMContentLoaded', ()=>{
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('nav.links');
  if(toggle && links){
    toggle.addEventListener('click', ()=> links.classList.toggle('open'));
  }
});

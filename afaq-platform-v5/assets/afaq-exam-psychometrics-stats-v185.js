/* V185: aggregate descriptive statistics and Shapiro-Wilk normality test (Royston approximation, n>=12).
   No data is embedded. All inputs are score frequency counts, 0..40. */
(function(root){
'use strict';
function poly(c,x){let t=0;for(let i=c.length-1;i>=0;i--)t=t*x+c[i];return t}
// Acklam rational approximation to the standard-normal quantile.
function invNorm(p){
 if(!(p>0&&p<1))return p===0?-Infinity:p===1?Infinity:NaN;
 const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239];
 const b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572];
 const c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783];
 const d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
 const horner=(z,t)=>z.reduce((r,v)=>r*t+v,0);
 if(p<.02425){const q=Math.sqrt(-2*Math.log(p));return horner(c,q)/(horner(d,q)*q+1)}
 if(p>.97575){const q=Math.sqrt(-2*Math.log(1-p));return -horner(c,q)/(horner(d,q)*q+1)}
 const q=p-.5,r=q*q;return horner(a,r)*q/(horner(b,r)*r+1)
}
// Normal CDF via a standard polynomial approximation to erf.
function cdf(x){
 const t=1/(1+.3275911*Math.abs(x)/Math.SQRT2),z=Math.abs(x)/Math.SQRT2;
 const e=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-z*z);
 return .5*(1+(x<0?-e:e))
}
function quantile(xs,p){if(!xs.length)return null;const x=(xs.length-1)*p,l=Math.floor(x),h=Math.ceil(x);return xs[l]+(xs[h]-xs[l])*(x-l)}
function shapiro(xs,mean,ss){
 const n=xs.length,h=Math.floor(n/2);if(n<12||n>5000||ss<=0)return null;
 let a=Array.from({length:h},(_,i)=>invNorm((i+1-.375)/(n+.25)));
 const sum2=2*a.reduce((s,x)=>s+x*x,0),scale=Math.sqrt(sum2),r=1/Math.sqrt(n);
 const a1=poly([0,.221157,-.147981,-2.07119,4.434685,-2.706056],r)-a[0]/scale;
 const a2=poly([0,.042981,-.293762,-1.752461,5.682633,-3.582633],r)-a[1]/scale;
 const factor=Math.sqrt((sum2-2*a[0]**2-2*a[1]**2)/(1-2*a1*a1-2*a2*a2));
 a=a.map((v,i)=>i===0?a1:i===1?a2:-v/factor);
 let numerator=0;for(let i=0;i<h;i++)numerator+=a[i]*(xs[n-i-1]-xs[i]);
 const W=Math.max(0,Math.min(1,numerator*numerator/ss));
 const l=Math.log(n),m=poly([-1.5861,-.31082,-.083751,.0038915],l),s=Math.exp(poly([-.4803,-.082676,.0030302],l));
 const p=W>=1?1:Math.max(0,Math.min(1,1-cdf((Math.log1p(-W)-m)/s)));
 return {W,p,reject:p<.05}
}
const bands=[{lo:36,hi:40,level:'أ',color:'pearl'},{lo:32,hi:35,level:'ب',color:'gold'},{lo:26,hi:31,level:'ج',color:'green'},{lo:20,hi:25,level:'د',color:'blue'},{lo:0,hi:19,level:'هـ',color:'pink'}];
const intervals=[[0,4],[5,9],[10,14],[15,19],[20,24],[25,29],[30,34],[35,40]];
function aggregate(groups){
 const frequency=Array(41).fill(0);let roster=0,recorded=0,missing=0,invalid=0,approved=0,updated_at=null;
 for(const g of groups){roster+=g.roster;recorded+=g.recorded;missing+=g.missing;invalid+=g.invalid;approved+=g.approved;
 for(let i=0;i<41;i++)frequency[i]+=Number(g.frequency[i]||0);
 if(g.updated_at&&(!updated_at||g.updated_at>updated_at))updated_at=g.updated_at}
 return {class_name:'الشعب الثلاث مجتمعة',roster,recorded,missing,invalid,approved,updated_at,frequency}
}
function calculate(group){
 const f=group.frequency.map(Number);if(f.length!==41||f.some(x=>!Number.isInteger(x)||x<0))throw Error('invalid_frequency');
 const n=f.reduce((a,b)=>a+b,0);if(n!==group.recorded||n>500)throw Error('invalid_count');
 const xs=f.flatMap((c,x)=>Array(c).fill(x)),count=(a,b)=>f.slice(a,b+1).reduce((x,y)=>x+y,0),pct=x=>n?100*x/n:null;
 const mean=n?xs.reduce((a,b)=>a+b,0)/n:null,ss=n?xs.reduce((a,b)=>a+(b-mean)**2,0):null;
 const sd=n>1?Math.sqrt(ss/(n-1)):null,m2=n?ss/n:null,m3=n?xs.reduce((a,b)=>a+(b-mean)**3,0)/n:null,m4=n?xs.reduce((a,b)=>a+(b-mean)**4,0)/n:null;
 const skew=n>2&&m2>0?Math.sqrt(n*(n-1))/(n-2)*m3/m2**1.5:null;
 const excess=n>3&&m2>0?(n-1)/((n-2)*(n-3))*((n+1)*(m4/m2**2-3)+6):null;
 const modes=n?f.map((c,i)=>c===Math.max(...f)?i:null).filter(v=>v!==null):[];
 const normal=shapiro(xs,mean,ss);
 const distribution=intervals.map(([lo,hi])=>({lo,hi,count:count(lo,hi),expected:sd>0?n*(cdf((hi+.5-mean)/sd)-cdf((lo-.5-mean)/sd)):null}));
 const qq=sd>0?xs.map((y,i)=>({x:mean+sd*invNorm((i+.625)/(n+.25)),y})):[]; // Blom plotting positions.
 return {...group,n,mean,performance:mean===null?null:mean/40*100,sd,variance:sd===null?null:sd**2,skew,excess,normal,min:n?xs[0]:null,max:n?xs[n-1]:null,median:quantile(xs,.5),q1:quantile(xs,.25),q3:quantile(xs,.75),modes,mode_count:n?Math.max(...f):null,high:count(30,40),highPercent:pct(count(30,40)),half:count(20,40),halfPercent:pct(count(20,40)),belowHalf:count(0,19),perfect:f[40],bands:bands.map(b=>({...b,count:count(b.lo,b.hi),percent:pct(count(b.lo,b.hi))})),distribution,expectedOutside:sd>0?n*(cdf((-.5-mean)/sd)+1-cdf((40.5-mean)/sd)):null,qq}
}
root.AfaqExamPsychStats185={aggregate,calculate,shapiro};
})(typeof window!=='undefined'?window:globalThis);

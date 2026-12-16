export const initial=()=>({quantity:0,multiplier:2});
export function validate(v){
 if(!v||Object.keys(v).sort().join(',')!=='multiplier,quantity'||![v.quantity,v.multiplier].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))throw Error('Invalid synthetic values');
 return {quantity:v.quantity,multiplier:v.multiplier};
}
export const calculate=v=>{const x=validate(v);return x.quantity*x.multiplier};

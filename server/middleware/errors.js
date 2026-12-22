export const wrap=f=>(req,res,next)=>Promise.resolve(f(req,res,next)).catch(next);export const fail=(m)=>{throw Object.assign(Error(m),{status:400})};

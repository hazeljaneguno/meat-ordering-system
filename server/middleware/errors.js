export const wrap = f => (req,res,next) => Promise.resolve().then(()=>f(req,res,next)).catch(next);
export const fail = (message,status=400) => { throw Object.assign(new Error(message),{status}); };

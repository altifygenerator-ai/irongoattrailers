// Public contract for future inventory. Deliberately returns no assets until a
// reviewed, server-side inventory adapter is implemented. No customer data.
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({message:'Method not allowed.'});}
 return res.status(200).json({version:1,mode:'prelaunch',bookingsEnabled:false,items:[]});
}

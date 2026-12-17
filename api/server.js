// Suno Studio Music API — from scratch, no external music service.
// POST /generate {title,prompt,lyrics,style} -> WAV audio
// GET /health -> JSON. Auth: Authorization: Bearer suno_...
const http=require("http");
function hash(s){let h=0;for(let i=0;i<s.length;i++)h=(h<<5)-h+s.charCodeAt(i)|0;return Math.abs(h)}
function makeWav(song){
  const sr=44100,dur=12,n=sr*dur,data=new Float32Array(n);
  const scales={"Texas country":[196,220,247,294,330,392],"Red dirt":[175,196,220,262,294,349],"808 trap":[55,65,73,82,98,110],"Pop":[262,294,330,392,440,523],"Rock":[165,196,220,247,294,330],"Worship":[196,247,294,392,494,587]};
  const scale=scales[song.style]||scales["Texas country"];let seed=hash((song.title||"")+(song.prompt||"")+(song.style||""));
  const rand=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
  for(let bar=0;bar<6;bar++){const root=scale[Math.floor(rand()*3)];
    for(let i=0;i<sr*2;i++){const t=i/sr,idx=bar*sr*2+i;if(idx>=n)break;
      data[idx]+=0.05*Math.sin(2*Math.PI*root*t)+0.04*Math.sin(2*Math.PI*root*1.25*t)+0.03*Math.sin(2*Math.PI*root*1.5*t);}
    for(let note=0;note<8;note++){const f=scale[Math.floor(rand()*scale.length)]*2,start=bar*sr*2+note*sr/4;
      for(let i=0;i<sr/4;i++){const idx=start+i;if(idx>=n)break;data[idx]+=0.07*Math.sin(2*Math.PI*f*(i/sr))*Math.exp(-i/(sr*0.08));}}
  }
  const buf=Buffer.alloc(44+n*2);
  buf.write("RIFF",0);buf.writeUInt32LE(36+n*2,4);buf.write("WAVEfmt ",8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write("data",36);buf.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)buf.writeInt16LE(Math.max(-32767,Math.min(32767,data[i]*32767)),44+i*2);
  return buf;
}
const server=http.createServer((req,res)=>{
  res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Headers","Content-Type,Authorization");res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");
  if(req.method==="OPTIONS"){res.writeHead(204);return res.end()}
  if(req.url==="/health"){res.writeHead(200,{"Content-Type":"application/json"});return res.end(JSON.stringify({ok:true,service:"suno-studio-music-api",fromScratch:true}))}
  if(req.url==="/generate"&&req.method==="POST"){
    const auth=req.headers.authorization||"";
    if(process.env.REQUIRE_API_KEY==="true"&&!auth.startsWith("Bearer suno_")){res.writeHead(401,{"Content-Type":"application/json"});return res.end(JSON.stringify({error:"Bearer suno_ API key required"}))}
    let body="";req.on("data",c=>body+=c);req.on("end",()=>{let song={};try{song=JSON.parse(body||"{}")}catch(e){}
      const wav=makeWav(song);res.writeHead(200,{"Content-Type":"audio/wav","Content-Length":wav.length});res.end(wav)});
    return;
  }
  res.writeHead(404,{"Content-Type":"application/json"});res.end(JSON.stringify({error:"not found",endpoints:["GET /health","POST /generate"]}));
});
if(require.main===module)server.listen(process.env.PORT||8787,()=>console.log("Suno Studio Music API on "+(process.env.PORT||8787)));
module.exports={makeWav,server};

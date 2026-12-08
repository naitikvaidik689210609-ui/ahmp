import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { Globe, Plus, RefreshCw, Trash2, ShieldCheck, AlertTriangle } from 'lucide-react';

type DnsRecord = { id: string; type: string; name: string; content: string; proxied?: boolean; ttl?: number };
export function CloudflareView() {
  const [config,setConfig] = useState({ token:'', zoneId:'', domain:'' });
  const [configured,setConfigured] = useState(false);
  const [records,setRecords] = useState<DnsRecord[]>([]);
  const [name,setName] = useState('panel');
  const [ip,setIp] = useState('');
  const [proxied,setProxied] = useState(true);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function load() {
    const c = await apiFetch<{configured:boolean;domain:string;zoneId:string}>('/api/cloudflare/config');
    setConfigured(c.configured); setConfig(v=>({...v,domain:c.domain,zoneId:c.zoneId}));
    if(c.configured) { const r=await apiFetch<{records:DnsRecord[]}>('/api/cloudflare/records'); setRecords(r.records); }
  }
  useEffect(()=>{ void load().catch(e=>setMessage(e.message)); },[]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try { await apiFetch('/api/cloudflare/config',{method:'PUT',body:JSON.stringify(config)}); setConfig(v=>({...v,token:''})); await load(); setMessage('Cloudflare connection saved and verified.'); }
    catch(e){setMessage(e instanceof Error?e.message:'Connection failed');} finally{setBusy(false);}
  }
  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try { await apiFetch('/api/cloudflare/records',{method:'POST',body:JSON.stringify({name,ip,proxied})}); setIp(''); await load(); setMessage('DNS record created/updated.'); }
    catch(e){setMessage(e instanceof Error?e.message:'DNS update failed');} finally{setBusy(false);}
  }
  async function remove(id:string) {
    if(!confirm('Delete this DNS record?')) return;
    setBusy(true); try { await apiFetch(`/api/cloudflare/records/${encodeURIComponent(id)}`,{method:'DELETE'}); await load(); setMessage('DNS record deleted.'); }
    catch(e){setMessage(e instanceof Error?e.message:'Delete failed');} finally{setBusy(false);}
  }
  const field='w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-violet-400';
  return <div className="space-y-6">
    <div><h2 className="text-xl font-bold text-white flex items-center gap-2"><Globe className="h-5 w-5"/> Cloudflare DNS</h2>
      <p className="mt-1 text-sm text-slate-400">Connect an existing Cloudflare zone and manage panel/VPS hostnames without Cloudflare Zero Trust.</p></div>
    <form onSubmit={save} className="rounded-xl border border-violet-500/20 bg-slate-900/60 p-5 space-y-3">
      <h3 className="font-semibold text-white">Cloudflare connection</h3>
      <label className="block text-xs text-slate-400">API Token (stored encrypted; leave blank to keep current)</label>
      <input className={field} type="password" autoComplete="new-password" placeholder="Cloudflare API token" value={config.token} onChange={e=>setConfig(v=>({...v,token:e.target.value}))}/>
      <label className="block text-xs text-slate-400">Zone ID</label><input required className={field} value={config.zoneId} onChange={e=>setConfig(v=>({...v,zoneId:e.target.value}))} placeholder="Cloudflare Zone ID"/>
      <label className="block text-xs text-slate-400">Root domain (e.g. example.com)</label><input required className={field} value={config.domain} onChange={e=>setConfig(v=>({...v,domain:e.target.value}))} placeholder="example.com"/>
      <p className="text-xs text-slate-500">Create a scoped API token with Zone:Read and DNS:Edit for this zone only.</p>
      <button disabled={busy} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{configured?'Update connection':'Connect Cloudflare'}</button>
    </form>
    {configured && <form onSubmit={create} className="rounded-xl border border-white/10 bg-slate-900/60 p-5 space-y-3">
      <h3 className="font-semibold text-white">Add panel / VPS DNS record</h3>
      <div className="grid gap-3 md:grid-cols-2">
        <div><label className="text-xs text-slate-400">Hostname (subdomain only)</label><input className={field} value={name} onChange={e=>setName(e.target.value)} placeholder="panel or vps-001"/></div>
        <div><label className="text-xs text-slate-400">VPS public IPv4</label><input className={field} value={ip} onChange={e=>setIp(e.target.value)} placeholder="203.0.113.10"/></div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={proxied} onChange={e=>setProxied(e.target.checked)}/> Cloudflare proxy (HTTP/HTTPS only; disable for SSH/game ports)</label>
      <button disabled={busy} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white"><Plus className="mr-1 inline h-4 w-4"/> Create / update DNS</button>
    </form>}
    <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
      <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold text-white">DNS records</h3><button onClick={()=>void load()} className="text-sm text-violet-300"><RefreshCw className="mr-1 inline h-4 w-4"/>Refresh</button></div>
      {!configured ? <p className="text-sm text-slate-400">Connect Cloudflare to view DNS records.</p> : records.length===0 ? <p className="text-sm text-slate-400">No DNS records found.</p> :
      <div className="space-y-2">{records.map(r=><div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-950/60 p-3 text-sm">
        <div><div className="font-medium text-white">{r.name}</div><div className="text-xs text-slate-400">{r.type} · {r.content} · {r.proxied?'Proxied':'DNS only'}</div></div>
        <button onClick={()=>void remove(r.id)} className="text-rose-300"><Trash2 className="h-4 w-4"/></button>
      </div>)}</div>}
    </div>
    {message && <p role="status" className="rounded-lg border border-white/10 p-3 text-sm text-slate-200">{message}</p>}
    <p className="flex gap-2 text-xs text-amber-300"><AlertTriangle className="h-4 w-4 shrink-0"/> DNS records do not install a reverse proxy or TLS certificate by themselves. Configure Nginx/Caddy and HTTPS on the target VPS. Cloudflare proxy does not proxy arbitrary SSH or Minecraft ports.</p>
  </div>;
}

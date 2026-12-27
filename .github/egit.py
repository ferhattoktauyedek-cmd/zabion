import json,os,random,hashlib,subprocess,gc,torch
from transformers import AutoModelForCausalLM as AM,AutoTokenizer as AT
from peft import LoraConfig,get_peft_model
from huggingface_hub import HfApi
oku=lambda f,v:json.load(open(f,encoding='utf-8')) if os.path.exists(f) else v
yaz=lambda f,v:json.dump(v,open(f,'w',encoding='utf-8'),ensure_ascii=False)
D=oku('bilgi/ogrenme.json',{'notlar':[]}); H=oku('bilgi/ornekler.json',{'gorulen':[],'liste':[]})
yeni=[(a,n['kaynak'][0]) for n in D['notlar'] for a in n['alinti'] if a not in H['gorulen']][:150]
def uret(m,t,soru,n):
    x=t.apply_chat_template([{'role':'user','content':soru}],add_generation_prompt=True,return_tensors='pt',return_dict=True)
    y=m.generate(**x,max_new_tokens=n,do_sample=False)
    return t.decode(y[0][x['input_ids'].shape[1]:],skip_special_tokens=True)
if yeni:
    A='Qwen/Qwen2.5-1.5B-Instruct'; t=AT.from_pretrained(A); m=AM.from_pretrained(A,torch_dtype=torch.float32)
    for al,url in yeni:
        H['gorulen'].append(al)
        r=uret(m,t,'Yalnizca su cumleye dayanarak Turkce bir soru ve cevap yaz. Sadece JSON: {"soru":"","cevap":""}\n'+al,200)
        try: j=json.loads(r[r.find('{'):r.rfind('}')+1]); s,c=str(j['soru']),str(j['cevap'])
        except Exception: continue
        if uret(m,t,f'Kaynak: {al}\nCevap: {c}\nCevap kaynaga tamamen uyuyor mu? Yalnizca EVET ya da HAYIR.',5).strip().upper().startswith('EVET'):
            H['liste'].append({'soru':s,'cevap':c,'kaynak':url})
    del m; gc.collect(); yaz('bilgi/ornekler.json',H)
# kaynaga gore ayrim: sinav makaleleri hicbir zaman egitime girmez
sinavda=lambda o:int(hashlib.md5(o['kaynak'].encode()).hexdigest(),16)%8==0
sinav=[o for o in H['liste'] if sinavda(o)]; egitim=[o for o in H['liste'] if not sinavda(o)]
for _ in range(300):
    a,b,c=random.randint(12,999),random.randint(3,99),random.randint(1,999)
    egitim.append({'soru':f'{a}*{b}+{c} kaç eder?','cevap':f'Önce {a}*{b}={a*b}. Sonra {a*b}+{c}={a*b+c}.'})
if len(H['liste'])<200 or len(sinav)<15: print('Veri az:',len(egitim),len(sinav)); raise SystemExit
S='Qwen/Qwen2.5-0.5B-Instruct'; t=AT.from_pretrained(S)
def kod(o):
    a=t.apply_chat_template([{'role':'system','content':"Sen Zabion'sun."},{'role':'user','content':o['soru']}],add_generation_prompt=True,tokenize=False)
    n=len(t(a,add_special_tokens=False)['input_ids']); i=t(a+o['cevap']+'<|im_end|>',add_special_tokens=False)['input_ids'][:512]
    return torch.tensor([i]),torch.tensor([[-100]*n+i[n:]])
@torch.no_grad()
def hata(m):
    m.eval(); return sum(m(input_ids=i,labels=l).loss.item() for i,l in map(kod,sinav))/len(sinav)
api=HfApi(token=os.environ['HF_TOKEN']); depo=api.whoami()['name']+'/zabion-ogrenci'
api.create_repo(depo,exist_ok=True)
var=api.file_exists(depo,'model/config.json')
eski=AM.from_pretrained(depo if var else S,subfolder='model' if var else '',torch_dtype=torch.float32,token=os.environ['HF_TOKEN'])
once=hata(eski); del eski; gc.collect()
m=get_peft_model(AM.from_pretrained(S,torch_dtype=torch.float32),LoraConfig(r=16,lora_alpha=32,task_type='CAUSAL_LM'))
opt=torch.optim.AdamW([p for p in m.parameters() if p.requires_grad],lr=2e-4)
for tur in range(3):
    m.train(); random.shuffle(egitim)
    for o in egitim[:600]:
        i,l=kod(o); m(input_ids=i,labels=l).loss.backward(); opt.step(); opt.zero_grad()
sonra=hata(m); kayit={'depo':depo,'once':once,'sonra':sonra,'ornek':len(egitim),'yayinlandi':sonra<once}
print(kayit)
if sonra<once:
    m=m.merge_and_unload(); m.save_pretrained('birlesik'); t.save_pretrained('birlesik')
    subprocess.run('git clone -q --depth 1 https://github.com/ggml-org/llama.cpp /tmp/l && python /tmp/l/convert_hf_to_gguf.py birlesik --outtype q8_0 --outfile zabion.gguf',shell=True,check=True)
    api.upload_folder(folder_path='birlesik',path_in_repo='model',repo_id=depo)
    api.upload_file(path_or_fileobj='zabion.gguf',path_in_repo='zabion.gguf',repo_id=depo)
    yaz('bilgi/ogrenci.json',kayit)

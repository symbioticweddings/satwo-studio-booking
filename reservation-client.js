/* sa'two studio. Mode-separated reservation API client. */
(function(root) {
"use strict";
const STORE = "satwo:reservation-private:v1";
const PUBLIC_STORE = "satwo:reservation-public:v1";
const HEX = /^[a-f0-9]{64}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const validSlot = s => !!s && typeof s.deco === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(s.deco) && DATE.test(s.booking_date) && TIME.test(s.slot_time);
function slotFrom(s) {
  const slot = {deco: s?.deco, booking_date: s?.booking_date, slot_time: String(s?.slot_time || "").slice(0,5)};
  if (!validSlot(slot)) throw Error("INVALID_SLOT_RESPONSE");
  return slot;
}
function sameSlot(a,b){return !!a&&!!b&&a.deco===b.deco&&a.booking_date===b.booking_date&&a.slot_time===b.slot_time;}
function validSelection(s){
  return !!s && validSlot(s.primary) && (!s.extra || validSlot(s.extra) && !sameSlot(s.primary,s.extra) &&
      s.primary.deco===s.extra.deco && s.primary.booking_date===s.extra.booking_date) &&
      Number.isSafeInteger(s.pax) && s.pax>0 && s.pax<=25;
}
function sameSelection(a,b){
  return validSelection(a)&&validSelection(b)&&sameSlot(a.primary,b.primary)&&
      ((!a.extra&&!b.extra)||sameSlot(a.extra,b.extra))&&a.pax===b.pax;
}
function matchesSelection(hold,selection){
  return !!hold && validSelection(selection) && hold.slots.length===(selection.extra?2:1)&&
      sameSlot(hold.slots[0],selection.primary)&&(!selection.extra||sameSlot(hold.slots[1],selection.extra));
}
function randomCredential(c){return Array.from(c.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");}
function checkoutUrl(value) {
  const url = new URL(value);
  if(url.protocol!=="https:" || url.hostname!=="gate.chip-in.asia" || url.port || url.username || url.password) throw Error("INVALID_CHECKOUT_URL");
  return url.href;
}
function approvedMatch(result,approved){
  return ["total_amount","deposit_amount","balance_after_deposit"].every((k,i)=>{
    const v=result[k];
    return v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Math.round(Number(v)*100)===approved[i];
  });
}
function parseReservation(data,prior=null){
  if(data?.success!==true || !ID.test(data.reservation_id||"") || !["active","converted","released","expired"].includes(data.status)) throw Error("INVALID_RESERVATION_RESPONSE");
  if(prior&&data.reservation_id!==prior.id) throw Error("RESERVATION_MISMATCH");
  const token=data.reservation_token||prior?.token;
  if(!HEX.test(token||"")) throw Error("INVALID_RESERVATION_TOKEN");
  const expiry=Date.parse(data.expires_at), server=Date.parse(data.server_time);
  if(!Number.isFinite(expiry)||!Number.isFinite(server)||!Array.isArray(data.slots)) throw Error("INVALID_RESERVATION_TIMING");
  if(prior&&expiry!==prior.expiry) throw Error("RESERVATION_DEADLINE_CHANGED");
  if(data.slots.length<1||data.slots.length>2) throw Error("INVALID_RESERVATION_SLOTS");
  const slots=[...data.slots].sort((a,b)=>a.slot_position-b.slot_position).map((s,i)=>{
    if(s.slot_position!==i+1) throw Error("INVALID_SLOT_POSITION");
    return slotFrom(s);
  });
  if(slots.length===2&&(slots[0].deco!==slots[1].deco||slots[0].booking_date!==slots[1].booking_date||sameSlot(slots[0],slots[1])))throw Error("INVALID_RESERVED_PAIR");
  if(prior&&!sameSlot(prior.slots[0],slots[0])) throw Error("PRIMARY_SLOT_CHANGED");
  const remaining=Math.max(0,expiry-server);
  if(remaining>900000) throw Error("INVALID_RESERVATION_DURATION");
  return {id:data.reservation_id,token,status:data.status,expiry,server,slots};
}
class ReservationClient {
  constructor({storage,crypto,request,mode="test",now=()=>performance.now()}){
    if(!["test","live"].includes(mode)) throw Error("INVALID_BOOKING_MODE");
    this.mode=mode;this.store=mode==="test"?STORE:PUBLIC_STORE;
    this.storage=storage;this.crypto=crypto;this.request=request;this.now=now;this.clockEnd=0;this.clockVerified=false;
    this.state={credential:null,pending:null,hold:null,checkout:null,intent:null,pax:null,uncertain:false};
    this.storageFailed=false;
    try{
      const raw=storage.getItem(this.store);
      if(raw){
        const s=JSON.parse(raw);
        if(!HEX.test(s.credential||"") || (s.intent&&(!validSelection(s.intent)||!["reserving","releasing"].includes(s.intent.phase))) || (s.pending&&(!UUID.test(s.pending.id)||!validSlot(s.pending.slot))) || (s.hold&&(!ID.test(s.hold.id)||!HEX.test(s.hold.token)||!Array.isArray(s.hold.slots)||!s.hold.slots.every(validSlot))) || (s.checkout&&(!s.hold||!UUID.test(s.checkout.payload?.idempotency_key)||!Array.isArray(s.checkout.approved)||s.checkout.approved.length!==3))) throw Error("INVALID_SAVED_STATE");
        this.state={...this.state,...s};
      }
    }catch{this.storageFailed=true;}
  }
  save(){
    if(this.storageFailed) throw Error("SESSION_STORAGE_UNAVAILABLE");
    try {this.storage.setItem(this.store,JSON.stringify(this.state));}
    catch{this.storageFailed=true;throw Error("SESSION_STORAGE_UNAVAILABLE");}
  }
  clear(){
    this.state.pending=null;this.state.hold=null;this.state.checkout=null;this.state.intent=null;this.state.uncertain=false;this.state.pax=null;this.clockEnd=0;this.clockVerified=false;this.save();
  }
  credentials(){
    if(!this.state.credential){this.state.credential=randomCredential(this.crypto);this.save();}
    return {session_credential:this.state.credential};
  }
  auth(){
    if(!this.state.hold) throw Error("RESERVATION_REQUIRED");
    return {...this.credentials(),reservation_id:this.state.hold.id,reservation_token:this.state.hold.token};
  }
  remaining(){
    return this.clockVerified?Math.max(0,Math.ceil((this.clockEnd-this.now())/1000)):0;
  }
  update(data,started){
    if(typeof data.is_private_test==="boolean" && data.is_private_test!==(this.mode==="test"))throw Error("RESERVATION_MODE_MISMATCH");
    const hold=parseReservation(data,this.state.hold);
    this.clockEnd=started+Math.max(0,hold.expiry-hold.server);this.clockVerified=true;
    this.state.hold=hold;this.state.pending=null;this.state.uncertain=false;this.save();
    return hold;
  }
  async create(slot,token){
    if(this.state.hold||this.state.checkout) throw Error("RESERVATION_EXISTS");
    if(!validSlot(slot)) throw Error("INVALID_SLOT");
    const creds=this.credentials();
    if(this.state.pending&&!sameSlot(this.state.pending.slot,slot))throw Error("PENDING_CREATION");
    const wasPending=!!this.state.pending;
    if(!wasPending){this.state.pending={id:this.crypto.randomUUID(),slot};this.save();}
    const started=this.now();
    try {
      const data=await this.request({action:"create",...creds,...slot,creation_request_id:this.state.pending.id,turnstile_token:token});
      if(data.success!==true) {
        // Only a first, explicit rejection can safely discard the creation request.
        // A recovered/uncertain request retains its original identity.
        if(!wasPending&&["RESERVATION_UNAVAILABLE","INVALID_RESERVATION_REQUEST","RATE_LIMIT","TURNSTILE_FAILED","TURNSTILE_UNAVAILABLE","RESERVATION_SECURITY_PENDING","PUBLIC_BOOKING_CLOSED","RATE_LIMIT_UNAVAILABLE","RESERVATION_REQUIRED"].includes(data.code)){this.state.pending=null;this.save();}
        throw Error(data.code||"RESERVATION_UNAVAILABLE");
      }
      const hold=parseReservation(data);
      if(!sameSlot(hold.slots[0],slot)) throw Error("PRIMARY_SLOT_MISMATCH");
      return this.update(data,started);
    } catch(e){throw e;}
  }
  async get(){
    const started=this.now(),data=await this.request({action:"get",...this.auth()});
    if(data.success!==true) throw Error(data.code||"RESERVATION_UNAVAILABLE");
    return this.update(data,started);
  }
  async change(action,slot){
    if(this.state.checkout||!["add","remove"].includes(action))throw Error("CHECKOUT_LOCKED");
    const started=this.now();this.state.uncertain=true;this.save();
    const data=await this.request({action,...this.auth(),...(action==="add"?slot:{})});
    if(data.success!==true)throw Error(data.code||"RESERVATION_UNAVAILABLE");
    const parsed=parseReservation(data,this.state.hold);
    if(parsed.status!=="active"||(action==="add"&&(!sameSlot(parsed.slots[1],slot)||parsed.slots.length!==2))||(action==="remove"&&parsed.slots.length!==1))throw Error("RESERVATION_CHANGE_UNVERIFIED");
    return this.update(data,started);
  }
  async release(){
    if(this.state.checkout)throw Error("CHECKOUT_LOCKED");
    this.state.uncertain=true;this.save();
    const data=await this.request({action:"release",...this.auth()});
    if(data.success!==true||data.reservation_id!==this.state.hold.id||!["released","expired"].includes(data.status))throw Error(data.code||"RELEASE_UNVERIFIED");
    this.clear();
  }
  // Only call after explicit customer confirmation. Store the requested group before
  // any network mutation, so an interrupted two-slot reservation cannot become a
  // silently accepted one-slot checkout.
  async reserveSelection(selection,getToken){
    if(this.state.checkout||!validSelection(selection)||typeof getToken!=="function")throw Error("INVALID_SELECTION");
    if(this.state.intent){
      if(!sameSelection(this.state.intent,selection))throw Error("SELECTION_CONFIRMATION_CONFLICT");
    }else{
      if(this.state.hold||this.state.pending||this.state.uncertain)throw Error("PREVIOUS_RESERVATION_UNVERIFIED");
      this.credentials();
      this.state.intent={primary:slotFrom(selection.primary),extra:selection.extra?slotFrom(selection.extra):null,pax:selection.pax,phase:"reserving"};
      this.save();
    }
    const intent=this.state.intent;
    const releasePartial=async()=>{
      intent.phase="releasing";this.save();
      await this.release();
      return {status:"released",reason:"SELECTION_UNAVAILABLE"};
    };
    let h;
    if(this.state.hold){
      h=await this.get();
    }else{
      try{
        if(intent.phase!=="reserving")throw Error("RELEASE_UNVERIFIED");
        const token=await getToken();
        h=await this.create(intent.primary,token);
      }catch(e){
        // No server request has been accepted if neither pending nor hold exists.
        // Uncertain creation keeps its original request ID and full selection.
        if(!this.state.pending&&!this.state.hold){this.state.intent=null;this.save();}
        throw e;
      }
    }
    if(["released","expired"].includes(h.status)){
      this.clear();return {status:h.status,reason:"SELECTION_UNAVAILABLE"};
    }
    if(h.status!=="active")throw Error("SELECTION_UNVERIFIED");
    if(intent.phase==="releasing"||!sameSlot(h.slots[0],intent.primary)||this.remaining()<=0)return releasePartial();
    if(!matchesSelection(h,intent)){
      if(!intent.extra||h.slots.length!==1)return releasePartial();
      try{h=await this.change("add",intent.extra);}
      catch{
        // The add may have committed even when its response was lost. Read
        // server state before deciding whether to keep or release the group.
        h=await this.get();
        if(["released","expired"].includes(h.status)){
          this.clear();return {status:h.status,reason:"SELECTION_UNAVAILABLE"};
        }
        if(h.status!=="active")throw Error("SELECTION_UNVERIFIED");
        if(!matchesSelection(h,intent))return releasePartial();
      }
    }
    if(!matchesSelection(h,intent)||this.remaining()<=0)return releasePartial();
    this.state.pax=intent.pax;this.state.intent=null;this.save();
    return {status:"active",hold:h};
  }
  setCheckout(payload,approved){
    if(this.state.checkout||this.state.intent||!this.state.hold||this.state.hold.status!=="active"||this.state.uncertain||this.remaining()<120)throw Error("CHECKOUT_NOT_READY");
    if(!Array.isArray(approved)||approved.length!==3||approved.some(x=>!Number.isSafeInteger(x)||x<0)) throw Error("INVALID_APPROVED_AMOUNT");
    this.state.checkout={payload:{...payload,idempotency_key:this.crypto.randomUUID()},approved:[...approved],slots:structuredClone(this.state.hold.slots)};
    this.save();
  }
  async pay(token){
    const pending=this.state.checkout;
    if(!pending)throw Error("CHECKOUT_REQUIRED");
    // Always inspect the reservation first. Converted bookings can only recover payment.
    const hold=await this.get();
    if(["released","expired"].includes(hold.status))return {success:false,code:"RESERVATION_INACTIVE_VERIFIED",reservation_status:hold.status};
    if(!["active","converted"].includes(hold.status))throw Error("CHECKOUT_INACTIVE");
    if(!Array.isArray(pending.slots)||pending.slots.length!==hold.slots.length||!pending.slots.every((s,i)=>sameSlot(s,hold.slots[i])))throw Error("CHECKOUT_SLOTS_CHANGED");
    const action=hold.status==="converted"?"recover_payment":"convert";
    if(action==="convert"&&this.remaining()<120)return {success:false,code:"RESERVATION_TIME_INSUFFICIENT_VERIFIED",reservation_status:"active"};
    if(action==="convert"&&!token)return {success:false,code:"TURNSTILE_FAILED"};
    const result=await this.request({action,...this.auth(),...pending.payload,...(token?{turnstile_token:token}:{})});
    if(result.success!==true) return result;
    if(!approvedMatch(result,pending.approved)||!HEX.test(result.confirmation_token||"")||result.reservation_id!==hold.id||result.mode!==this.mode)throw Error("PAYMENT_RESPONSE_UNVERIFIED");
    if(result.payment_status==="paid"&&result.payment_confirmed===true)return {...result,checkout_url:null};
    if(result.payment_status==="pending"&&result.can_resume_checkout===true&&Date.parse(result.payment_expires_at)>Date.parse(result.server_time)&&Date.parse(result.payment_expires_at)===hold.expiry&&Date.parse(result.payment_expires_at)-Date.parse(result.server_time)>0&&this.remaining()>0)return {...result,checkout_url:checkoutUrl(result.checkout_url)};
    throw Error("PAYMENT_RESPONSE_UNVERIFIED");
  }
}
const api={ReservationClient,STORE,PUBLIC_STORE,validSlot,sameSlot,validSelection,sameSelection,matchesSelection,parseReservation,approvedMatch,checkoutUrl};
if(typeof module==="object"&&module.exports)module.exports=api;else root.SatwoReservation=api;
})(typeof window!=="undefined"?window:this);

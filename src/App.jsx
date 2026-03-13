import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, ScanLine, History, Camera, Activity, Bookmark, Heart, Plus,
  Zap, ChevronLeft, Music, Eye, Star, ArrowRight, Trash2,
  Database, Menu, X, Cpu, Info, User, Fingerprint, Lock, CheckCircle,
  Video, Link as LinkIcon, UploadCloud, RefreshCw, AlertTriangle
} from 'lucide-react';

// 🌟 อัปเดตสำหรับการ Deploy: ตรวจจับลิงก์ Backend อัตโนมัติ
const getApiBase = () => {
  // ถ้ามีการตั้งค่า Environment Variable จากระบบ Cloud (Vercel)
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // ถ้าไม่มี ให้วิ่งหา IP ในเครื่อง (ใช้พอร์ต 10000 หนีปัญหาพอร์ต 5000 ชนกันบน Mac)
  return `${window.location.protocol}//${window.location.hostname}:10000`;
};

const API_BASE = getApiBase();

const handleImageError = (e, name) => {
  e.target.onerror = null; e.target.src = `https://placehold.co/400x400/18181b/ffffff?text=${encodeURIComponent(name || 'Product')}`;
};

const emotionThemes = {
  happy: { bg: 'bg-[#FF5A00]', text: 'text-[#FF5A00]', lightBg: 'bg-[#FFF3EC]', gradientBg: 'from-[#FFF3EC] to-orange-100', emoji: '😊', aiReason: "สภาวะอารมณ์เชิงบวก ระบบเลือกสินค้าที่เสริมสร้างพลังงานและการเฉลิมฉลอง", audio: 'High Pitch', visual: 'Smile Detected', color: '#FF5A00' },
  sad: { bg: 'bg-[#0055FF]', text: 'text-[#0055FF]', lightBg: 'bg-[#F0F5FF]', gradientBg: 'from-[#F0F5FF] to-blue-100', emoji: '😢', aiReason: "ตรวจพบสภาวะพักตัว คัดสรรสินค้าที่เน้นความสบายและการดูแลตัวเองเพื่อคืนสมดุล", audio: 'Low Energy', visual: 'Frown Detected', color: '#0055FF' },
  angry: { bg: 'bg-[#E50000]', text: 'text-[#E50000]', lightBg: 'bg-[#FFF0F0]', gradientBg: 'from-[#FFF0F0] to-red-100', emoji: '😠', aiReason: "พบสัญญาณความเครียด คัดสรรเครื่องมือที่ช่วยระบายพลังงานและผ่อนคลาย", audio: 'High Amp', visual: 'Vocal Stress', color: '#E50000' },
  neutral: { bg: 'bg-[#00A859]', text: 'text-[#00A859]', lightBg: 'bg-[#F0FFF6]', gradientBg: 'from-[#F0FFF6] to-emerald-100', emoji: '😐', aiReason: "อารมณ์อยู่ในเกณฑ์ปกติ เหมาะกับสินค้าที่เน้นฟังก์ชันเพื่อความ Productive ในทุกวัน", audio: 'Balanced Pitch', visual: 'Steady State', color: '#00A859' }
};

// ==========================================
// 📸 TRI-MODE SCANNER UI
// ==========================================
const TriModeScanner = ({ initiateAI, setErrorMessage }) => {
  const [mode, setMode] = useState('live');
  const [urlInput, setUrlInput] = useState('');
  
  const videoRef = useRef(null);
  const previewVideoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [cameraLocked, setCameraLocked] = useState(false);
  
  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then(devices => {
        const videoInputs = devices.filter(device => device.kind === 'videoinput');
        setHasMultipleCameras(videoInputs.length > 1);
      });
    }

    if (mode !== 'live' || recordedBlob) {
      if (stream) stream.getTracks().forEach(t => t.stop());
      return;
    }
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraLocked(true);
      return;
    }

    const startCamera = async () => {
      try {
        if (stream) stream.getTracks().forEach(t => t.stop());
        const newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: true });
        setStream(newStream);
        if (videoRef.current) videoRef.current.srcObject = newStream;
        setCameraLocked(false);
      } catch (e) { 
        setCameraLocked(true);
      }
    };
    startCamera();
    return () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
  }, [mode, facingMode, recordedBlob]);

  useEffect(() => {
    if (recordedBlob && previewVideoRef.current) {
      previewVideoRef.current.src = URL.createObjectURL(recordedBlob.data);
    }
  }, [recordedBlob]);

  const startRecording = () => {
    if (!stream) return;
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => {
      const mimeType = recorder.mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: mimeType });
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      setRecordedBlob({ data: blob, ext: ext }); 
    };
    
    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
    setRecordTime(0);

    timerRef.current = setInterval(() => {
      setRecordTime(prev => {
        if (prev >= 4) { stopRecording(); return 5; }
        return prev + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    clearInterval(timerRef.current);
  };

  const handleRecordClick = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  const handleRetake = () => {
    setRecordedBlob(null);
    setRecordTime(0);
  };

  const handleAnalyzeRecorded = () => {
    if (!recordedBlob) return;
    const formData = new FormData();
    formData.append('file', recordedBlob.data, `live_record.${recordedBlob.ext}`);
    initiateAI(formData);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    initiateAI(formData);
  };

  const handleLinkSubmit = () => {
    if (!urlInput) {
      setErrorMessage("Please enter a valid URL to initiate analysis.");
      return;
    }
    const formData = new FormData();
    formData.append('url', urlInput);
    initiateAI(formData, true);
  };

  return (
    <div className="flex flex-col h-full items-center justify-start px-6 pt-8 pb-32 text-center relative z-10 w-full max-w-[340px] mx-auto overflow-y-auto scrollbar-hide">
      <h2 className="text-3xl font-black mb-6 uppercase tracking-tighter text-zinc-900 shrink-0">User Input</h2>
      
      <div className="bg-zinc-200/50 p-1.5 rounded-[20px] flex items-center justify-between w-full mb-8 shadow-inner shrink-0 relative z-20">
        <button onClick={() => setMode('live')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all ${mode === 'live' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}><Video size={14}/> Live</button>
        <button onClick={() => setMode('upload')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all ${mode === 'upload' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}><UploadCloud size={14}/> Upload</button>
        <button onClick={() => setMode('link')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all ${mode === 'link' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}><LinkIcon size={14}/> Link</button>
      </div>

      <div className="w-full flex-grow flex flex-col items-center">
        {mode === 'live' && (
          <div className="relative w-full aspect-[3/4] bg-black rounded-[40px] overflow-hidden shadow-2xl mb-6 animate-in zoom-in duration-300 shrink-0">
            {cameraLocked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500 bg-zinc-900 px-8 text-center z-30">
                <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mb-4">
                  <Lock size={28} className="text-zinc-400" />
                </div>
                <p className="text-white font-bold text-lg mb-2 tracking-tight">Camera Locked</p>
                <p className="text-xs text-zinc-400 leading-relaxed mb-6">Camera requires HTTPS. On iPhone, please allow camera permissions or use Upload mode.</p>
                <button onClick={() => setMode('upload')} className="bg-white text-zinc-900 px-6 py-3 rounded-full text-[11px] font-black uppercase tracking-widest active:scale-95 transition-transform">
                  Use Upload Mode
                </button>
              </div>
            ) : !recordedBlob ? (
              <>
                <div className="absolute top-6 left-6 w-8 h-8 border-t-4 border-l-4 border-white/50 rounded-tl-2xl z-10"></div>
                <div className="absolute top-6 right-6 w-8 h-8 border-t-4 border-r-4 border-white/50 rounded-tr-2xl z-10"></div>
                <div className="absolute bottom-6 left-6 w-8 h-8 border-b-4 border-l-4 border-white/50 rounded-bl-2xl z-10"></div>
                <div className="absolute bottom-6 right-6 w-8 h-8 border-b-4 border-r-4 border-white/50 rounded-br-2xl z-10"></div>
                
                <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`} />
                {!stream && <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500 bg-zinc-900"><Camera size={32} className="mb-2 opacity-50"/><p className="text-[10px] uppercase font-bold tracking-widest mt-2 px-6 text-center">Activating Optics...</p></div>}
                
                {!isRecording && stream && hasMultipleCameras && (
                  <button onClick={() => setFacingMode(f => f === 'user' ? 'environment' : 'user')} className="absolute top-6 right-6 w-10 h-10 bg-black/30 backdrop-blur-md rounded-full flex items-center justify-center text-white z-10 border border-white/20 active:scale-95"><RefreshCw size={16} /></button>
                )}

                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
                  {isRecording && <span className="text-white text-xs font-mono font-bold mb-2 bg-red-500/80 px-2 py-0.5 rounded backdrop-blur-sm animate-pulse">00:0{recordTime}</span>}
                  <button onClick={handleRecordClick} disabled={!stream} className="w-16 h-16 bg-transparent border-4 border-white rounded-full flex items-center justify-center shadow-xl transition-all">
                    <div className={`transition-all duration-300 bg-red-500 ${isRecording ? 'w-6 h-6 rounded-md' : 'w-12 h-12 rounded-full'}`}></div>
                  </button>
                </div>
              </>
            ) : (
              <>
                <video ref={previewVideoRef} autoPlay loop playsInline controls className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`} />
                <div className="absolute inset-0 border-4 border-zinc-200 rounded-[40px] pointer-events-none"></div>
                
                <div className="absolute bottom-6 left-0 w-full px-6 flex gap-3 z-20">
                  <button onClick={handleRetake} className="flex-1 bg-white/20 backdrop-blur-md text-white py-3.5 rounded-[20px] font-bold text-[11px] uppercase tracking-widest border border-white/20 active:scale-95 transition-all shadow-md">
                    Retake
                  </button>
                  <button onClick={handleAnalyzeRecorded} className="flex-1 bg-white text-zinc-900 py-3.5 rounded-[20px] font-bold text-[11px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">
                    Analyze
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {mode === 'upload' && (
          <div className="relative w-full aspect-[3/4] rounded-[40px] border-2 border-dashed border-zinc-300 bg-white shadow-xl flex flex-col items-center justify-center cursor-pointer group hover:border-zinc-400 hover:bg-zinc-50/50 transition-all animate-in zoom-in duration-300 shrink-0">
            <div className="w-24 h-24 bg-zinc-900 rounded-[32px] flex items-center justify-center mb-6 shadow-2xl group-hover:scale-110 transition-all pointer-events-none"><UploadCloud size={36} className="text-white" /></div>
            <h3 className="font-black text-zinc-900 text-lg pointer-events-none">Select Media</h3>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.2em] mt-2 pointer-events-none">MP4 • MOV</p>
            <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50" accept="video/*" onChange={handleFileUpload} />
          </div>
        )}

        {mode === 'link' && (
          <div className="w-full aspect-[3/4] rounded-[40px] bg-white border border-zinc-200 shadow-xl flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-300 relative overflow-hidden shrink-0">
            <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-100 blur-3xl rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
            <div className="w-20 h-20 bg-zinc-900 rounded-[28px] flex items-center justify-center mb-8 shadow-xl relative z-10"><LinkIcon size={32} className="text-white" /></div>
            <h3 className="font-bold text-zinc-900 text-xl mb-2 relative z-10">Link Analysis</h3>
            <p className="text-xs text-zinc-500 mb-8 relative z-10">Paste a URL (YouTube, Shorts)</p>
            <input type="text" placeholder="https://youtube.com/..." value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-zinc-900 text-center text-sm outline-none focus:border-zinc-400 transition-colors mb-6 shadow-inner relative z-10" />
            <button onClick={handleLinkSubmit} className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-transform shadow-md relative z-10">Start Analysis</button>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// ADMIN COMMAND CENTER COMPONENT
// ==========================================
const AdminDashboard = ({ adminStats, allProducts, setShowAddModal, deleteProduct, setIsAdmin, scanHistory, showAddModal, newProduct, setNewProduct, handleAddProduct, imageFile, setImageFile }) => {
  const [avgAccuracy, setAvgAccuracy] = useState("0.00");
  const [latestAccuracy, setLatestAccuracy] = useState("0.00");

  useEffect(() => {
    if (scanHistory && scanHistory.length > 0) {
      const validScans = scanHistory.map(s => parseFloat(s.confidence)).filter(n => !isNaN(n));
      if (validScans.length > 0) {
        const sum = validScans.reduce((a, b) => a + b, 0);
        setAvgAccuracy((sum / validScans.length).toFixed(2));
        setLatestAccuracy(validScans[0].toFixed(2));
      }
    }
  }, [scanHistory]);

  if (!adminStats) return <div className="p-10 text-white text-center flex flex-col items-center justify-center h-full bg-black"><Activity className="animate-spin mb-4" size={32}/>Loading System...</div>;
  
  const { happy, sad, angry, neutral } = adminStats.distribution;
  const total = Object.values(adminStats.distribution).reduce((a, b) => a + b, 0) || 1;
  
  const getCoords = (percent) => [Math.cos(2 * Math.PI * percent), Math.sin(2 * Math.PI * percent)];
  let cumulativePercent = 0;
  const slices = Object.entries(adminStats.distribution).map(([key, val]) => {
    const percent = val / total;
    const startX = getCoords(cumulativePercent)[0];
    const startY = getCoords(cumulativePercent)[1];
    cumulativePercent += percent;
    const endX = getCoords(cumulativePercent)[0];
    const endY = getCoords(cumulativePercent)[1];
    const largeArcFlag = percent > 0.5 ? 1 : 0;
    return { key, pathData: `M 0 0 L ${startX} ${startY} A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY} Z`, color: emotionThemes[key].color };
  });

  return (
    <div className="flex-grow overflow-y-auto scrollbar-hide bg-[#0A0A0A] text-white p-6 animate-in slide-in-from-bottom duration-500 pb-32">
      <div className="flex justify-between items-center mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span><span className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase">System Online</span></div>
          <h2 className="text-2xl font-black tracking-tight">COMMAND CENTER</h2>
        </div>
        <button onClick={() => setIsAdmin(false)} className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center"><X size={20}/></button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="col-span-2 bg-zinc-900 border border-zinc-800 rounded-[28px] p-5 flex justify-between items-center">
          <div>
             <Activity size={20} className="text-zinc-500 mb-2" />
             <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Total Scans</p>
          </div>
          <p className="text-4xl font-mono">{adminStats.totalScans}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-[24px] p-4 flex flex-col justify-between">
          <Activity size={18} className="text-emerald-500 mb-2" />
          <div>
            <p className="text-[9px] text-zinc-500 font-bold uppercase mb-0.5">Avg System Accuracy</p>
            <p className="text-2xl font-mono">{avgAccuracy}%</p>
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-[24px] p-4 flex flex-col justify-between">
          <Zap size={18} className="text-indigo-500 mb-2" />
          <div>
            <p className="text-[9px] text-zinc-500 font-bold uppercase mb-0.5">Latest Scan Accuracy</p>
            <p className="text-2xl font-mono">{latestAccuracy}%</p>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-6 mb-8 flex flex-col items-center">
        <h3 className="text-sm font-bold uppercase tracking-widest mb-6 w-full text-left text-zinc-400">Emotion Distribution</h3>
        <div className="flex items-center justify-center gap-8 w-full">
           <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="-1 -1 2 2" className="rotate-[-90deg] w-full h-full overflow-visible">
                {total === 0 ? <circle cx="0" cy="0" r="1" fill="#222" /> : slices.map(slice => (
                  <path key={slice.key} d={slice.pathData} fill={slice.color} className="stroke-[#0A0A0A] stroke-[0.05]" />
                ))}
              </svg>
              <div className="absolute inset-5 bg-zinc-900 rounded-full flex flex-col items-center justify-center shadow-inner">
                <span className="text-[9px] font-bold text-zinc-500 uppercase">VIBE</span>
              </div>
           </div>
           <div className="space-y-2 flex-grow">
              {Object.entries(adminStats.distribution).map(([key, val]) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full`} style={{backgroundColor: emotionThemes[key].color}}></div>
                    <span className="text-[10px] font-bold uppercase text-zinc-300">{key}</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">{total > 0 ? Math.round((val/total)*100) : 0}%</span>
                </div>
              ))}
           </div>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Inventory</h3>
        <button onClick={() => setShowAddModal(true)} className="text-[10px] font-black bg-white text-black px-4 py-2 rounded-full uppercase flex items-center gap-1 hover:bg-zinc-200"><Plus size={12}/> Add Item</button>
      </div>
      
      <div className="space-y-3 mb-10">
        {allProducts.length === 0 ? <p className="text-center text-zinc-600 text-xs py-4">No products in database.</p> : null}
        {allProducts.map(p => (
          <div key={p.id} className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4 flex items-center justify-between group hover:bg-zinc-900 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-zinc-800 rounded-lg overflow-hidden shrink-0"><img src={p.image} className="w-full h-full object-cover" onError={(e) => handleImageError(e, p.name)} /></div>
              <div><h4 className="text-xs font-bold text-zinc-200 truncate w-32">{p.name}</h4><p className="text-[9px] text-zinc-500 uppercase font-bold mt-0.5">{p.mood} • {p.price}</p></div>
            </div>
            <button onClick={() => deleteProduct(p.id)} className="w-8 h-8 text-zinc-600 hover:text-red-500 transition-colors flex items-center justify-center bg-zinc-800/50 rounded-lg"><Trash2 size={14}/></button>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowAddModal(false)}></div>
          <div className="relative w-full bg-zinc-900 rounded-[32px] p-6 border border-zinc-800 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Add New Product</h3>
            <div className="space-y-3">
              <input type="text" placeholder="ชื่อสินค้า (Name)" value={newProduct.name} onChange={e=>setNewProduct({...newProduct, name: e.target.value})} className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white outline-none focus:border-zinc-500" />
              <div className="flex gap-3">
                <input type="text" placeholder="แบรนด์ (Brand)" value={newProduct.brand} onChange={e=>setNewProduct({...newProduct, brand: e.target.value})} className="w-1/2 bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white outline-none focus:border-zinc-500" />
                <input type="text" placeholder="ราคา (Price)" value={newProduct.price} onChange={e=>setNewProduct({...newProduct, price: e.target.value})} className="w-1/2 bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white outline-none focus:border-zinc-500" />
              </div>
              <select value={newProduct.mood} onChange={e=>setNewProduct({...newProduct, mood: e.target.value})} className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white outline-none focus:border-zinc-500 uppercase">
                <option value="happy">Happy</option><option value="sad">Sad</option><option value="angry">Angry</option><option value="neutral">Neutral</option>
              </select>
              
              <div className="relative w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm flex items-center justify-between cursor-pointer outline-none focus-within:border-zinc-500 group transition-all">
                <span className={imageFile ? "text-cyan-400 font-bold truncate pointer-events-none" : "text-zinc-500 pointer-events-none"}>
                  {imageFile ? imageFile.name : "คลิกเพื่อเลือกไฟล์รูปภาพสินค้า..."}
                </span>
                <UploadCloud size={18} className={imageFile ? "text-cyan-500 pointer-events-none" : "text-zinc-500 group-hover:text-white transition-colors pointer-events-none"} />
                <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50" />
              </div>

              <textarea placeholder="รายละเอียดสินค้า" value={newProduct.detail} onChange={e=>setNewProduct({...newProduct, detail: e.target.value})} className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white outline-none focus:border-zinc-500 h-16 resize-none" />
              <textarea placeholder="เหตุผลที่ AI แนะนำ (Vibe Logic)" value={newProduct.vibe_logic} onChange={e=>setNewProduct({...newProduct, vibe_logic: e.target.value})} className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-sm text-white outline-none focus:border-zinc-500 h-16 resize-none" />
              
              <div className="flex gap-3 mt-4 pt-2">
                <button onClick={() => { setShowAddModal(false); setImageFile(null); }} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase text-zinc-400 border border-zinc-800">Cancel</button>
                <button onClick={handleAddProduct} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-white text-black flex items-center justify-center gap-2"><CheckCircle size={14}/> Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function VibeSenseApp() {
  const [activeTab, setActiveTab] = useState('home'); 
  const [scanState, setScanState] = useState('idle'); 
  const [selectedEmotion, setSelectedEmotion] = useState('neutral'); 
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [analysisStep, setAnalysisStep] = useState("");
  const [savedItems, setSavedItems] = useState([]);
  const [quickViewItem, setQuickViewItem] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMenuClosing, setIsMenuClosing] = useState(false); 
  const [catalogFilter, setCatalogFilter] = useState('All');
  
  const [isAppLoaded, setIsAppLoaded] = useState(false);
  const [isIntroFading, setIsIntroFading] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminStats, setAdminStats] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [newProduct, setNewProduct] = useState({
    name: '', brand: '', price: '', mood: 'happy', image: '', detail: '', vibe_logic: ''
  });
  
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsIntroFading(true);
    }, 2500);

    const removeTimer = setTimeout(() => {
      setIsAppLoaded(true);
    }, 3500);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  const closeMenu = () => {
    setIsMenuClosing(true);
    setTimeout(() => { setIsMenuOpen(false); setIsMenuClosing(false); }, 400); 
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/products`);
      if (!response.ok) throw new Error('Network error');
      const data = await response.json();
      setAllProducts(Array.isArray(data) ? data : []);
      setIsLoadingData(false);
    } catch (error) {
      console.warn("กำลังรอเชื่อมต่อ Backend...");
      setTimeout(fetchProducts, 3000); 
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (isMounted) fetchProducts();
    return () => { isMounted = false; };
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/admin/stats`);
      const data = await response.json();
      setAdminStats(data);
    } catch (e) { console.error("Error fetching stats", e); }
  };

  const handleAdminLogin = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword })
      });
      if (res.ok) {
        setIsAdmin(true); setShowAdminLogin(false); setAdminPassword(""); fetchStats();
      } else { setErrorMessage("รหัสผ่านไม่ถูกต้อง (Invalid Password)"); }
    } catch (e) { setErrorMessage("ไม่สามารถเชื่อมต่อระบบหลังบ้านได้"); }
  };

  const handleAddProduct = async () => {
    try {
      if (imageFile) {
        const formData = new FormData();
        formData.append('name', newProduct.name);
        formData.append('brand', newProduct.brand);
        formData.append('price', newProduct.price);
        formData.append('mood', newProduct.mood);
        formData.append('detail', newProduct.detail);
        formData.append('vibe_logic', newProduct.vibe_logic);
        formData.append('image', imageFile);

        await fetch(`${API_BASE}/api/products`, {
          method: 'POST',
          body: formData
        });
      } else {
        await fetch(`${API_BASE}/api/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newProduct)
        });
      }

      setShowAddModal(false);
      setNewProduct({ name: '', brand: '', price: '', mood: 'happy', image: '', detail: '', vibe_logic: '' });
      setImageFile(null); 
      fetchProducts(); 
    } catch (e) { 
      setErrorMessage("เกิดข้อผิดพลาดในการเพิ่มสินค้า"); 
    }
  };

  const deleteProduct = async (id) => {
    if(!window.confirm("ยืนยันการลบสินค้าชิ้นนี้ออกจากฐานข้อมูล?")) return;
    try {
      await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
      fetchProducts(); 
    } catch (e) { setErrorMessage("เกิดข้อผิดพลาดในการลบสินค้า"); }
  };

  const getProductsByMood = (mood) => {
    if (!mood || !allProducts) return [];
    return allProducts.filter(p => p.mood && p.mood.toLowerCase() === mood.toLowerCase());
  };

  const [scanHistory, setScanHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('userScanHistory')) || []; } catch (e) { return []; }
  });

  useEffect(() => { localStorage.setItem('userScanHistory', JSON.stringify(scanHistory)); }, [scanHistory]);

  const initiateAI = async (formData, isUrl = false) => {
    setScanState('analyzing'); setLoadingProgress(0);
    const steps = isUrl 
      ? ["Downloading Video Stream...", "Isolating Audio Frames...", "Processing AI Logic..."]
      : ["Connecting Sensor...", "Extracting Voice Timbre...", "Fusing Audio-Visual Tensor..."];
    let stepIdx = 0;
    
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => Math.min(prev + (isUrl ? 1.5 : 5), 90));
      if(stepIdx < steps.length) { setAnalysisStep(steps[stepIdx]); stepIdx++; }
    }, isUrl ? 1000 : 400);

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, { method: 'POST', body: formData });
      const result = await res.json();
      clearInterval(progressInterval); setLoadingProgress(100);
      setAnalysisStep("Finalizing Prediction...");
      
      if (!res.ok || result.error) throw new Error(result.error);

      setTimeout(() => {
        const detected = result.emotion?.toLowerCase() || 'neutral';
        setSelectedEmotion(detected);
        setScanHistory([{ id: Date.now(), emotion: detected, date: result.timestamp, confidence: result.confidence }, ...scanHistory]);
        setScanState('result');
      }, 800);
    } catch (error) {
      clearInterval(progressInterval); 
      setErrorMessage(error.message);
      setScanState('idle');
    }
  };

  const toggleSave = (productId) => {
    setSavedItems(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]);
  };

  const resetScanner = () => { setScanState('idle'); };

  // ==========================================
  // STANDARD VIEWS
  // ==========================================
  const renderHomeView = () => {
    const homeProducts = (allProducts || []).filter(p => p?.mood === 'happy').slice(0, 3);
    return (
      <div className="flex-grow overflow-y-auto scrollbar-hide pb-32 px-6 pt-14 bg-[#FAFAFA] animate-in fade-in duration-700">
        <div className="flex justify-between items-center mb-10">
          <div className="space-y-1"><p className="text-zinc-400 text-[9px] font-bold uppercase tracking-widest">Multi-Modal AI Analysis</p><h1 className="text-3xl sm:text-4xl font-black text-zinc-900 tracking-tighter leading-tight mt-1">VibeSense<span className="text-zinc-300">.</span></h1></div>
          <div className="flex gap-3"><button onClick={() => setActiveTab('saved')} className="w-11 h-11 rounded-full bg-white border border-zinc-100 flex items-center justify-center shadow-sm relative"><Bookmark size={18} />{savedItems.length > 0 && (<span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-zinc-900 rounded-full border-2 border-white"></span>)}</button><button onClick={() => setIsMenuOpen(true)} className="w-11 h-11 rounded-full bg-zinc-900 text-white flex items-center justify-center shadow-sm"><Menu size={18} /></button></div>
        </div>
        <div onClick={() => { setActiveTab('scan'); resetScanner(); }} className="w-full bg-zinc-900 rounded-[32px] p-1 cursor-pointer transform hover:scale-[1.02] transition-transform duration-500 shadow-xl mb-10"><div className="w-full h-full border border-zinc-700/50 rounded-[28px] p-6 relative overflow-hidden bg-[url('https://www.transparenttextures.com/patterns/noise-lines.png')]"><div className="absolute top-0 right-0 w-48 h-48 bg-white/5 blur-3xl rounded-full translate-x-10 -translate-y-10"></div><div className="flex flex-col justify-between h-32 relative z-10"><div className="w-12 h-12 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/10"><Fingerprint size={24} className="text-white" /></div><div><h2 className="text-white font-medium text-xl tracking-tight">Start AI scan</h2><div className="flex items-center text-zinc-400 text-xs mt-1 font-medium">Tap to extract emotional metadata<ArrowRight size={14} className="ml-2" /></div></div></div></div></div>
        <div className="flex justify-between items-baseline mb-6"><h3 className="text-zinc-900 font-bold text-xl tracking-tight">The Collection</h3><span onClick={() => setActiveTab('catalog')} className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest cursor-pointer hover:text-zinc-900">See All</span></div>
        <div className="space-y-4 pb-6">
          {isLoadingData ? ( <div className="flex flex-col items-center py-10"><Activity size={24} className="animate-spin text-zinc-400 mb-3" /><p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest animate-pulse">Connecting DB...</p></div>
          ) : allProducts.length === 0 ? ( <div className="text-center text-zinc-400 text-sm py-8"><Database size={32} className="mx-auto mb-2 opacity-50" /><p>ไม่พบสินค้า (เช็ค Backend)</p></div>
          ) : ( homeProducts.map((item) => (
              <div key={item.id} onClick={() => setQuickViewItem(item)} className="w-full bg-white rounded-[24px] p-3 flex items-center gap-4 border border-zinc-100 shadow-sm cursor-pointer group">
                <div className="w-20 h-20 bg-[#F4F4F4] rounded-[18px] flex items-center justify-center overflow-hidden shrink-0"><img src={item.image} alt={item.name} className="w-full h-full object-cover" onError={(e) => handleImageError(e, item.name)} /></div>
                <div className="flex-grow py-1"><p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1">{item.brand}</p><h4 className="text-zinc-900 font-bold text-sm leading-tight mb-2 truncate pr-2">{item.name}</h4><p className="text-zinc-900 font-medium text-sm">{item.price}</p></div>
                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(item.id); }} className={`w-10 h-10 rounded-full flex items-center justify-center mr-2 ${savedItems.includes(item.id) ? 'bg-red-50 text-red-500' : 'bg-zinc-50 text-zinc-400'}`}><Heart size={18} fill={savedItems.includes(item.id) ? 'currentColor' : 'none'} /></button>
              </div>
          )))}
        </div>
      </div>
    );
  };

  const renderScanView = () => (
    <div className="flex-grow flex flex-col h-full bg-[#FAFAFA] relative animate-in fade-in duration-500">
      {scanState === 'idle' && <TriModeScanner initiateAI={initiateAI} setErrorMessage={setErrorMessage} />}
      
      {scanState === 'analyzing' && (
        <div className="flex flex-col items-center justify-center h-full w-full bg-[#FAFAFA] relative animate-in fade-in pb-20">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/noise-lines.png')] opacity-[0.03]"></div>
          <div className="relative w-48 h-48 flex items-center justify-center mb-12">
             <div className="absolute inset-0 border-[0.5px] border-zinc-200 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
             <div className="absolute inset-4 border border-zinc-300 rounded-full animate-ping" style={{ animationDuration: '2s', animationDelay: '0.5s' }}></div>
             <div className="w-24 h-24 bg-white backdrop-blur-xl rounded-full flex items-center justify-center z-10 border border-zinc-100 shadow-2xl"><Activity size={36} className="text-zinc-900 animate-pulse" /></div>
          </div>
          <div className="text-center w-full px-12 z-10">
            <h3 className="text-zinc-900 font-black text-2xl tracking-tight mb-3 uppercase italic">System Active</h3>
            <p className="text-zinc-400 text-[10px] font-mono uppercase tracking-[0.2em] mb-8 h-4">{analysisStep}</p>
            <div className="w-full h-[3px] bg-zinc-200 rounded-full overflow-hidden"><div className="h-full bg-zinc-900 transition-all duration-300 ease-out" style={{ width: `${loadingProgress}%` }}></div></div>
          </div>
        </div>
      )}
      
      {scanState === 'result' && renderResultView()}
    </div>
  );

  const renderResultView = () => {
    const currentEmotion = selectedEmotion || 'neutral';
    const theme = emotionThemes[currentEmotion] || emotionThemes.neutral;
    const items = getProductsByMood(currentEmotion);
    const heroProduct = items[0] || null;
    const gridProducts = items.slice(1, 5); 

    return (
      <div className="flex-grow flex flex-col h-full bg-[#FAFAFA] overflow-y-auto scrollbar-hide pb-32 animate-in slide-in-from-bottom duration-700">
        <div className={`px-6 pt-14 pb-6 grid grid-cols-3 items-center`}><div className="flex justify-start"><button onClick={() => setScanState('idle')} className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-900 shadow-sm"><ChevronLeft size={20} /></button></div><div className="flex justify-center whitespace-nowrap"><span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Vibe Analysis</span></div><div></div></div>
        <div className="px-6 mb-10 flex flex-col items-center text-center"><div className={`w-20 h-20 rounded-[24px] ${theme.lightBg} border border-white flex items-center justify-center text-4xl mb-4 shadow-sm`}>{theme.emoji}</div><h1 className="text-5xl font-black text-zinc-900 tracking-tighter capitalize leading-none mb-5">{currentEmotion}<span className={theme.text}>.</span></h1><div className="flex flex-wrap justify-center gap-2"><span className="px-3 py-1.5 bg-white border border-zinc-200 rounded-full text-[10px] font-bold text-zinc-600 uppercase tracking-widest flex items-center"><Music size={12} className="mr-1.5 text-zinc-400"/> {theme.audio}</span><span className="px-3 py-1.5 bg-white border border-zinc-200 rounded-full text-[10px] font-bold text-zinc-600 uppercase tracking-widest flex items-center"><Eye size={12} className="mr-1.5 text-zinc-400"/> {theme.visual}</span></div></div>
        <div className="px-6">
          <div className="flex justify-between items-end mb-5 px-1"><h3 className="text-zinc-900 font-bold text-2xl tracking-tight">The Drop</h3><span className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest">Curated</span></div>
          {items.length === 0 ? (
            <div className="w-full bg-white rounded-[32px] p-8 border border-zinc-200 text-center shadow-sm"><Database size={32} className="text-zinc-300 mb-3 mx-auto" /><p className="text-zinc-500 font-medium text-sm mb-1">ไม่มีข้อมูลใน Database</p></div>
          ) : (
            <>
              {heroProduct && (<div onClick={() => setQuickViewItem(heroProduct)} className={`w-full rounded-[32px] p-1.5 mb-4 ${theme.bg} shadow-xl relative cursor-pointer group`}><div className="bg-white rounded-[26px] p-6 h-[280px] flex flex-col justify-between relative overflow-hidden"><div className="flex justify-between items-start relative z-10"><span className={`px-3 py-1.5 rounded-full ${theme.lightBg} ${theme.text} text-[9px] font-bold uppercase tracking-widest`}>Top Match</span><button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(heroProduct.id); }} className="w-8 h-8 rounded-full bg-white/50 backdrop-blur-md flex items-center justify-center"><Heart size={18} fill={savedItems.includes(heroProduct.id) ? 'currentColor' : 'none'} className={savedItems.includes(heroProduct.id) ? 'text-red-500' : 'text-zinc-300'} /></button></div><div className="flex-grow flex items-center justify-center relative z-10 py-3"><img src={heroProduct.image} alt={heroProduct.name} className="h-full max-h-[140px] w-auto object-cover rounded-xl" onError={(e) => handleImageError(e, heroProduct.name)} /></div><div className="relative z-10 flex justify-between items-end"><div className="pr-2"><p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1">{heroProduct.brand}</p><h4 className="text-xl font-black text-zinc-900 leading-tight truncate">{heroProduct.name}</h4></div><span className={`text-lg font-black ${theme.text}`}>{heroProduct.price}</span></div></div></div>)}
              <div className="grid grid-cols-2 gap-4">
                {gridProducts.map(product => {
                  const isSaved = savedItems.includes(product.id);
                  return (<div key={product.id} onClick={() => setQuickViewItem(product)} className="bg-white border border-zinc-100 rounded-[28px] p-4 flex flex-col shadow-sm cursor-pointer"><div className="flex justify-between items-start mb-2"><span className="text-[8px] font-bold uppercase tracking-widest text-zinc-400 border border-zinc-100 px-2 py-1 rounded-full">{product.tag}</span><button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(product.id); }}><Heart size={14} fill={isSaved ? 'currentColor' : 'none'} className={isSaved ? 'text-red-500' : 'text-zinc-300'} /></button></div><div className="w-full h-24 bg-[#FAFAFA] rounded-[18px] flex items-center justify-center overflow-hidden mb-3"><img src={product.image} className="w-full h-full object-cover" onError={(e) => handleImageError(e, product.name)} /></div><div className="mt-auto"><p className="text-zinc-400 text-[9px] font-bold uppercase truncate">{product.brand}</p><h4 className="text-zinc-900 font-bold text-sm leading-tight mb-2 truncate">{product.name}</h4><div className="flex items-center justify-between"><p className="font-black text-zinc-900 text-sm">{product.price}</p><div className="w-6 h-6 rounded-full bg-zinc-900 text-white flex items-center justify-center"><Plus size={12} /></div></div></div></div>);
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderHistoryView = () => (
    <div className="flex-grow overflow-y-auto scrollbar-hide px-6 pt-14 pb-32 bg-[#FAFAFA] animate-in fade-in duration-500">
      <div className="flex justify-between items-baseline mb-8"><h2 className="text-3xl font-black text-zinc-900 tracking-tighter">History</h2><span onClick={() => setScanHistory([])} className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest cursor-pointer hover:text-red-500">Clear</span></div>
      <div className="flex flex-col">
        {(!scanHistory || scanHistory.length === 0) ? (
          <div className="text-center py-16 opacity-50"><History size={32} className="mx-auto text-zinc-400 mb-4" /><p className="text-zinc-500 text-sm font-medium">No extraction logs found.</p></div>
        ) : (
          scanHistory.map((item, index) => {
            const safeEmotion = item?.emotion ? item.emotion.toLowerCase() : 'neutral';
            const theme = emotionThemes[safeEmotion] || emotionThemes.neutral;
            const safeId = item?.id ? item.id.toString().slice(-4) : String(index).padStart(4, '0');
            return (
              <div key={item?.id || index} onClick={() => { setSelectedEmotion(safeEmotion); setScanState('result'); setActiveTab('scan'); }} className="w-full py-5 flex items-center justify-between border-b border-zinc-200 cursor-pointer group hover:bg-zinc-50">
                <div className="flex items-start gap-4"><div className={`mt-2.5 w-2 h-2 rounded-full ${theme?.bg || 'bg-zinc-500'}`}></div><div><div className="flex items-center gap-2 mb-1"><span className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-400">VIBE-{safeId}</span><span className="text-[9px] text-zinc-300">•</span><span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">{item?.date || 'Unknown'}</span></div><h4 className="font-black text-zinc-900 text-xl uppercase tracking-tighter">{safeEmotion}</h4></div></div>
                <div className="text-right"><div className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Accuracy</div><div className="text-xs font-black text-zinc-900">{item?.confidence || '95.0%'}</div></div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderCatalogView = () => {
    const filters = ['All', 'happy', 'sad', 'angry', 'neutral'];
    const filteredProducts = catalogFilter === 'All' ? (allProducts || []) : (allProducts || []).filter(p => p?.mood && p.mood.toLowerCase() === catalogFilter.toLowerCase());
    return (
      <div className="flex-grow overflow-y-auto scrollbar-hide px-6 pt-14 pb-32 bg-[#FAFAFA] animate-in fade-in">
        <div className="flex items-center justify-between mb-6"><div className="flex items-center"><button onClick={() => setActiveTab('home')} className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-900 shadow-sm mr-4"><ChevronLeft size={20} /></button><div><h2 className="text-3xl font-black text-zinc-900 tracking-tighter leading-none">Catalog</h2><p className="text-zinc-400 text-[10px] font-bold uppercase mt-1">{filteredProducts.length} Items Found</p></div></div></div>
        <div className="flex space-x-2 overflow-x-auto scrollbar-hide mb-6 pb-2 -mx-6 px-6">{filters.map(f => (<button key={f} onClick={() => setCatalogFilter(f)} className={`px-4 py-2 rounded-full text-[11px] font-bold uppercase whitespace-nowrap shadow-sm capitalize ${catalogFilter === f ? 'bg-zinc-900 text-white' : 'bg-white border border-zinc-200 text-zinc-400'}`}>{f}</button>))}</div>
        {isLoadingData ? ( <div className="flex justify-center py-20 opacity-50"><Activity className="animate-spin text-zinc-400" /></div>
        ) : filteredProducts.length === 0 ? ( <div className="text-center text-zinc-400 text-sm py-8"><Database size={32} className="mx-auto mb-2 opacity-50" /><p>ไม่พบสินค้า (เช็ค Backend)</p></div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.map(product => {
              const isSaved = savedItems.includes(product.id);
              return (<div key={product.id} onClick={() => setQuickViewItem(product)} className="bg-white border border-zinc-100 rounded-[28px] p-4 flex flex-col shadow-sm cursor-pointer"><div className="flex justify-between items-start mb-2"><span className="text-[8px] font-bold uppercase text-zinc-400 border border-zinc-100 px-2 py-1 rounded-full capitalize">{product.mood}</span><button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(product.id); }}><Heart size={14} fill={isSaved ? 'currentColor' : 'none'} className={isSaved ? 'text-red-500' : 'text-zinc-300'} /></button></div><div className="w-full h-24 bg-[#FAFAFA] rounded-[18px] flex items-center justify-center overflow-hidden mb-3"><img src={product.image} className="w-full h-full object-cover" onError={(e) => handleImageError(e, product.name)} /></div><div className="mt-auto"><p className="text-zinc-400 text-[9px] font-bold uppercase truncate">{product.brand}</p><h4 className="text-zinc-900 font-bold text-sm leading-tight mb-2 truncate">{product.name}</h4><div className="flex items-center justify-between"><p className="font-black text-zinc-900 text-sm">{product.price}</p><div className="w-6 h-6 rounded-full bg-zinc-900 text-white flex items-center justify-center"><Plus size={12} /></div></div></div></div>);
            })}
          </div>
        )}
      </div>
    );
  };

  const renderSavedView = () => {
    const mySavedProducts = (allProducts || []).filter(p => savedItems.includes(p.id));
    return (
      <div className="flex-grow overflow-y-auto scrollbar-hide px-6 pt-14 pb-32 bg-[#FAFAFA] animate-in fade-in">
        <div className="flex items-center mb-10"><button onClick={() => setActiveTab('home')} className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-900 shadow-sm mr-4"><ChevronLeft size={20} strokeWidth={1.5} /></button><h2 className="text-3xl font-black text-zinc-900 tracking-tighter">Saved</h2></div>
        {mySavedProducts.length === 0 ? ( <div className="flex flex-col items-center justify-center pt-24 opacity-50"><Bookmark size={48} className="mb-4 text-zinc-400" /><p className="text-zinc-600 font-bold text-sm">Your collection is empty</p></div>
        ) : (
          <div className="space-y-4">
            {mySavedProducts.map(product => (
              <div key={product.id} onClick={() => setQuickViewItem(product)} className="w-full bg-white rounded-[24px] p-4 flex items-center gap-4 border border-zinc-100 shadow-sm cursor-pointer"><div className="w-16 h-16 bg-[#F4F4F4] rounded-[16px] flex items-center justify-center overflow-hidden shrink-0"><img src={product.image} className="w-full h-full object-cover" onError={(e) => handleImageError(e, product.name)} /></div><div className="flex-grow py-1"><p className="text-zinc-400 text-[9px] font-bold uppercase mb-1">{product.brand}</p><h4 className="text-zinc-900 font-bold text-sm leading-tight mb-1">{product.name}</h4><p className="text-zinc-900 font-black text-sm">{product.price}</p></div><button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(product.id); }} className="w-10 h-10 flex items-center justify-center text-red-500"><Heart size={20} fill="currentColor" /></button></div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderAboutAIView = () => (
    <div className="flex-grow overflow-y-auto scrollbar-hide px-6 pt-14 pb-32 bg-[#FAFAFA] animate-in fade-in duration-500">
      <div className="flex items-center mb-8">
        <button onClick={() => setActiveTab('home')} className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-900 shadow-sm mr-4 shrink-0"><ChevronLeft size={20}/></button>
        <div><h2 className="text-3xl font-black text-zinc-900 tracking-tighter leading-none">The AI</h2></div>
      </div>
      
      <div className="w-full bg-white border border-zinc-100 rounded-[32px] p-8 mb-8 relative overflow-hidden shadow-sm flex flex-col items-center text-center">
        <div className="relative w-24 h-24 flex items-center justify-center mb-6">
          <div className="absolute inset-0 border border-zinc-200 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
          <div className="relative w-16 h-16 bg-zinc-900 rounded-2xl rotate-45 flex items-center justify-center shadow-xl z-10"><Cpu size={28} className="text-white -rotate-45 relative z-10" /></div>
        </div>
        <h3 className="text-zinc-900 font-black text-xl tracking-tight relative z-10 mb-2">Multi-Modal AI</h3>
        <p className="text-xs text-zinc-500 relative z-10 leading-relaxed px-2">ระบบประมวลผลคู่ขนานที่ผสาน <b>"ภาพ"</b> และ <b>"เสียง"</b> เข้าด้วยกัน เพื่อให้ AI เข้าใจความรู้สึกของมนุษย์ได้อย่างเป็นธรรมชาติที่สุด</p>
      </div>

      <div className="space-y-4">
        <div className="bg-white border border-zinc-100 rounded-[28px] p-5 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500"><Eye size={18} /></div>
            <div><h4 className="font-bold text-sm text-zinc-900">Visual Engine</h4></div>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            ทำหน้าที่เหมือน <b>"ดวงตา"</b> ของระบบ AI จะสุ่มตรวจจับการแสดงออกทางสีหน้าของคุณแบบเรียลไทม์ (Facial Landmarks) เพื่อประเมินว่าคุณกำลังมี Vibe แบบไหนอยู่
          </p>
        </div>
        
        <div className="bg-white border border-zinc-100 rounded-[28px] p-5 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-rose-500"></div>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-500"><Music size={18} /></div>
            <div><h4 className="font-bold text-sm text-zinc-900">Acoustic Engine</h4></div>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            ทำหน้าที่เหมือน <b>"หูทิพย์"</b> ระบบจะแยกเสียงร้องออกจากเสียงรบกวน แล้วจับโทนเสียง ความสั่น และพลังงาน เพื่อวิเคราะห์ความรู้สึกเบื้องลึกที่ซ่อนอยู่ในน้ำเสียงของคุณ
          </p>
        </div>
      </div>
    </div>
  );

  const renderAboutDeveloperView = () => (
    <div className="flex-grow overflow-y-auto scrollbar-hide px-6 pt-14 pb-32 bg-[#FAFAFA] animate-in fade-in">
      <div className="flex items-center mb-8">
        <button onClick={() => setActiveTab('home')} className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-900 shadow-sm mr-4 shrink-0">
          <ChevronLeft size={20}/>
        </button>
        <div><h2 className="text-3xl font-black text-zinc-900 tracking-tighter leading-none">Profile</h2></div>
      </div>
      <div className="bg-white border border-zinc-100 rounded-[32px] p-8 shadow-sm text-center flex flex-col items-center">
         <div className="w-32 h-32 rounded-full bg-zinc-100 border-4 border-white shadow-xl mb-6 flex items-center justify-center overflow-hidden">
           <img src="/indy.jpg" alt="Potchara" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
           <User size={48} className="text-zinc-300 hidden" />
         </div>
         <h3 className="text-2xl font-black text-zinc-900 mb-1">Potchara Maneeopast</h3>
         <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-6">Full Stack Developer</p>
         <div className="w-full text-left bg-zinc-50 rounded-[20px] p-4 mb-4"><h4 className="text-zinc-900 font-bold text-sm mb-2">About This Project</h4><p className="text-zinc-500 text-xs leading-relaxed">VibeSense คือโปรเจกต์ที่ผสานรวมเทคโนโลยี AI (Artificial Intelligemce) เข้ากับประสบการณ์การช้อปปิ้งสินค้า โดยใช้ Multi-Modal Emotion Recognition เพื่อแนะนำสินค้าที่ตรงกับสภาวะอารมณ์ของผู้ใช้งาน</p></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#E5E5E5] flex items-center justify-center font-sans sm:p-4">
      <div className="w-full h-[100dvh] sm:max-w-[400px] sm:h-[85vh] sm:max-h-[850px] bg-black sm:shadow-[0_40px_80px_rgba(0,0,0,0.2)] relative flex flex-col overflow-hidden sm:rounded-[48px] sm:border-[10px] sm:border-[#333]">
        <div className="w-full h-full bg-[#FAFAFA] flex flex-col relative">
          
          {/* ==========================================
              🌟 INTRO ANIMATION SCREEN
              ========================================== */}
          {!isAppLoaded && (
            <div className={`absolute inset-0 z-[300] bg-[#FAFAFA] flex flex-col items-center justify-center transition-all duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${isIntroFading ? 'opacity-0 scale-[1.15] pointer-events-none' : 'opacity-100 scale-100'}`}>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-gradient-to-tr from-cyan-100/50 to-indigo-100/50 blur-3xl rounded-full pointer-events-none"></div>

              <div className="relative flex flex-col items-center z-10">
                <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
                   <svg width="80" height="80" viewBox="0 0 100 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="overflow-visible">
                       <g transform="translate(0, 20)">
                           <rect x="20" y="50" width="10" height="30" rx="5" fill="#111827" className="animate-[eq-play_1.2s_ease-in-out_infinite_alternate]" style={{ transformOrigin: '50% 80px' }} />
                           <rect x="38" y="30" width="10" height="50" rx="5" fill="#111827" className="animate-[eq-play_0.9s_ease-in-out_infinite_alternate]" style={{ transformOrigin: '50% 80px', animationDelay: '0.2s' }} />
                           <rect x="56" y="45" width="10" height="35" rx="5" fill="#111827" className="animate-[eq-play_1.1s_ease-in-out_infinite_alternate]" style={{ transformOrigin: '50% 80px', animationDelay: '0.4s' }} />
                           <rect x="74" y="60" width="10" height="20" rx="5" fill="#111827" className="animate-[eq-play_1.3s_ease-in-out_infinite_alternate]" style={{ transformOrigin: '50% 80px', animationDelay: '0.6s' }} />
                       </g>
                       <circle cx="50" cy="25" r="8" fill="#111827" className="animate-[float-node_3s_ease-in-out_infinite]" />
                   </svg>
                </div>
                <h1 className="text-5xl font-black text-zinc-900 tracking-tighter animate-blur-reveal" style={{animationDelay: '0.2s'}}>VibeSense</h1>
                <div className="h-[2px] w-12 bg-gradient-to-r from-transparent via-zinc-300 to-transparent mt-6 mb-4 rounded-full animate-blur-reveal" style={{animationDelay: '0.5s'}}></div>
                <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-[0.4em] animate-blur-reveal" style={{animationDelay: '0.8s'}}>Discover Products by Mood</p>
              </div>
            </div>
          )}

          {/* RENDER VIEWS */}
          {isAdmin ? (
            <AdminDashboard 
              adminStats={adminStats} 
              allProducts={allProducts} 
              setShowAddModal={setShowAddModal} 
              deleteProduct={deleteProduct} 
              setIsAdmin={setIsAdmin} 
              scanHistory={scanHistory} 
              showAddModal={showAddModal} 
              newProduct={newProduct} 
              setNewProduct={setNewProduct} 
              handleAddProduct={handleAddProduct} 
              imageFile={imageFile} 
              setImageFile={setImageFile} 
            />
          ) : (
            <>
              {activeTab === 'home' && renderHomeView()}
              {activeTab === 'scan' && renderScanView()}
              {activeTab === 'history' && renderHistoryView()}
              {activeTab === 'saved' && renderSavedView()}
              {activeTab === 'catalog' && renderCatalogView()}
              {activeTab === 'about-ai' && renderAboutAIView()}
              {activeTab === 'profile' && renderAboutDeveloperView()}
            </>
          )}

          {/* HAMBURGER MENU */}
          {isMenuOpen && (
            <div className={`absolute inset-0 z-[100] bg-zinc-900/60 backdrop-blur-xl text-white px-6 py-14 flex flex-col ${isMenuClosing ? 'slide-up-menu' : 'slide-down-menu'}`}>
              <div className="flex justify-between items-center mb-16">
                <span className="text-white/70 text-[10px] font-bold uppercase tracking-widest">Navigation</span>
                <button onClick={closeMenu} className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white"><X size={20} /></button>
              </div>
              <div className="flex flex-col space-y-6">
                <div onClick={() => { setActiveTab('home'); closeMenu(); }} className="text-4xl font-black cursor-pointer">Home</div>
                <div onClick={() => { setActiveTab('about-ai'); closeMenu(); }} className="text-4xl font-black cursor-pointer">The AI</div>
                <div onClick={() => { setActiveTab('catalog'); closeMenu(); }} className="text-4xl font-black cursor-pointer">Catalog</div>
                <div onClick={() => { setActiveTab('profile'); closeMenu(); }} className="text-4xl font-black cursor-pointer">Profile</div>
                <div onClick={() => { setShowAdminLogin(true); closeMenu(); }} className="pt-10 flex items-center gap-3 text-white/30 hover:text-white transition-colors cursor-pointer border-t border-white/10"><Lock size={18}/><span className="text-sm font-bold uppercase tracking-widest">Internal Access</span></div>
              </div>
            </div>
          )}

          {/* ADMIN LOGIN MODAL */}
          {showAdminLogin && (
            <div className="absolute inset-0 z-[200] flex items-center justify-center p-6">
              <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowAdminLogin(false)}></div>
              <div className="relative w-full bg-zinc-900 rounded-[40px] p-10 border border-zinc-800 shadow-2xl text-center animate-in zoom-in duration-300">
                 <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-6"><Fingerprint className="text-white" size={32}/></div>
                 <h2 className="text-white text-xl font-bold mb-2">Admin Portal</h2>
                 <p className="text-zinc-500 text-xs mb-8">กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบควบคุม</p>
                 <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Password" className="w-full bg-black border border-zinc-800 rounded-2xl p-4 text-white text-center mb-6 outline-none focus:border-white transition-colors" />
                 <button onClick={handleAdminLogin} className="w-full bg-white text-black py-4 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-transform">Verify Access</button>
              </div>
            </div>
          )}

          {/* CUSTOM ERROR UI MODAL */}
          {errorMessage && (
            <div className="absolute inset-0 z-[200] flex flex-col justify-end">
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={() => setErrorMessage(null)}></div>
              <div className="relative w-full bg-zinc-900 rounded-t-[40px] pt-8 pb-12 px-8 shadow-2xl animate-in slide-in-from-bottom duration-300 border-t border-red-500/20 flex flex-col items-center text-center">
                <div className="w-16 h-1.5 bg-zinc-700 rounded-full mx-auto mb-8 shrink-0"></div>
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.2)]"><AlertTriangle className="text-red-500" size={28}/></div>
                <h2 className="text-2xl font-black text-white tracking-tight mb-2">Process Interrupted</h2>
                <p className="text-zinc-400 text-sm mb-6">The neural engine encountered an error while processing the source.</p>
                <div className="w-full bg-black rounded-[24px] p-5 mb-8 border border-zinc-800 max-h-32 overflow-y-auto scrollbar-hide">
                  <p className="text-red-400 text-[11px] font-mono text-left break-words leading-relaxed">{errorMessage}</p>
                </div>
                <button onClick={() => setErrorMessage(null)} className="w-full bg-white text-zinc-900 py-4 rounded-[20px] font-black text-xs uppercase tracking-widest active:scale-95 transition-transform shadow-[0_10px_40px_rgba(255,255,255,0.1)]">Acknowledge</button>
              </div>
            </div>
          )}

          {/* QUICK VIEW POPUP */}
          {quickViewItem && (() => {
            const theme = emotionThemes[quickViewItem.mood?.toLowerCase()] || emotionThemes.neutral;
            const isSaved = savedItems.includes(quickViewItem.id);
            return (
              <div className="absolute inset-0 z-[120] flex flex-col justify-end">
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in" onClick={() => setQuickViewItem(null)}></div>
                <div className="relative w-full h-[92%] sm:h-[90%] bg-white rounded-t-[40px] sm:rounded-[48px] pt-8 pb-8 px-6 sm:px-8 shadow-2xl animate-in slide-in-from-bottom flex flex-col">
                  <div className="flex justify-start mb-6 shrink-0"><button onClick={() => setQuickViewItem(null)} className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-900 shadow-sm transition-colors active:bg-zinc-50"><ChevronLeft size={20} /></button></div>
                  <div className="overflow-y-auto scrollbar-hide pb-6 flex-grow">
                    <div className={`w-full h-64 rounded-[20px] mb-8 bg-gradient-to-br ${theme.gradientBg} p-1.5 flex items-center justify-center shadow-sm relative`}><img src={quickViewItem.image} alt={quickViewItem.name} className="w-full h-full object-cover rounded-[16px] shadow-inner" onError={(e) => handleImageError(e, quickViewItem.name)} /></div>
                    <div className="mb-6"><div className="flex items-center justify-between mb-2"><p className="text-zinc-400 text-[11px] font-bold uppercase tracking-widest">{quickViewItem.brand}</p><span className={`text-[9px] font-bold uppercase px-3 py-1 rounded-full ${theme.lightBg} ${theme.text}`}>{quickViewItem.mood} MATCH</span></div><h2 className="text-4xl font-black leading-none tracking-tighter mb-3">{quickViewItem.name}</h2><div className="flex items-center gap-1 text-amber-500 font-bold text-sm"><Star size={14} fill="currentColor"/> {quickViewItem.rating || 4.9}</div></div>
                    <div className="w-full rounded-[24px] bg-zinc-50/80 border border-zinc-100 p-5 mb-4"><h4 className="font-bold text-xs uppercase mb-2 flex items-center gap-2"><Info size={14}/> Product Detail</h4><p className="text-xs text-zinc-600 leading-relaxed">{quickViewItem.detail || 'ไม่มีรายละเอียดสินค้า'}</p></div>
                    <div className="w-full rounded-[24px] bg-white border border-zinc-100 p-5 mb-4 shadow-sm"><h4 className="font-bold text-xs uppercase mb-2 flex items-center gap-2" style={{color: theme.color}}><Zap size={14}/> AI Insight</h4><p className="text-xs text-zinc-500 leading-relaxed">{quickViewItem.vibeReason || theme.aiReason}</p></div>
                  </div>
                  <div className="flex items-center justify-between pt-6 border-t border-zinc-100 shrink-0 mt-auto">
                    <div><p className="text-zinc-400 text-[10px] font-bold uppercase mb-1">Est. Price</p><p className="text-3xl font-black">{quickViewItem.price}</p></div>
                    <div className="flex gap-3"><button onClick={() => toggleSave(quickViewItem.id)} className={`w-14 h-14 rounded-[20px] border-2 flex items-center justify-center transition-all ${isSaved ? 'bg-red-50 border-red-100 text-red-500' : 'bg-white border-zinc-200 text-zinc-300 hover:bg-zinc-50'}`}><Heart size={24} fill={isSaved ? 'currentColor' : 'none'}/></button></div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* BOTTOM NAV */}
          {!(isAdmin || (activeTab === 'scan' && scanState === 'result')) && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[85%] z-50">
              <div className="bg-zinc-900/95 backdrop-blur-xl rounded-full px-6 py-4 flex items-center justify-between shadow-[0_20px_40px_rgba(0,0,0,0.2)] border border-white/10">
                <button onClick={() => setActiveTab('home')} className={`w-12 h-12 flex items-center justify-center ${activeTab === 'home' ? 'text-white' : 'text-zinc-500'}`}><Home size={22} /></button>
                <button onClick={() => { setActiveTab('scan'); setScanState('idle'); }} className={`w-12 h-12 rounded-full flex items-center justify-center ${activeTab === 'scan' ? 'bg-white text-zinc-900 shadow-lg' : 'bg-zinc-800 text-white'}`}><ScanLine size={20} /></button>
                <button onClick={() => setActiveTab('history')} className={`w-12 h-12 flex items-center justify-center ${activeTab === 'history' ? 'text-white' : 'text-zinc-500'}`}><History size={22} /></button>
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&family=JetBrains+Mono:wght@400;500;700&display=swap');
        body { font-family: 'Inter', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .slide-down-menu { animation: menuSlideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .slide-up-menu { animation: menuSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        /* 🌟 Premium Animations CSS */
        @keyframes menuSlideDown { 0% { transform: translateY(-100%); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
        @keyframes menuSlideUp { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-100%); opacity: 0; } }
        
        @keyframes eq-play {
          0% { transform: scaleY(0.4); }
          100% { transform: scaleY(1); }
        }
        @keyframes float-node {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        @keyframes blur-reveal {
          0% { filter: blur(12px); opacity: 0; transform: translateY(15px); }
          100% { filter: blur(0); opacity: 1; transform: translateY(0); }
        }
        .animate-blur-reveal {
          animation: blur-reveal 1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          opacity: 0; 
        }
      `}</style>
    </div>
  );
}
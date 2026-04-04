import { useState, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { collection, addDoc, getDocs, serverTimestamp, query, where } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { db, auth } from './firebase'; 

function App() {
  const [user, setUser] = useState(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState("");

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [history, setHistory] = useState([]);

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const genAI = new GoogleGenerativeAI(apiKey || "missing_key");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) fetchHistory(currentUser.uid);
      else { setHistory([]); setResults(null); }
    });
    return () => unsubscribe();
  }, []);

  const fetchHistory = async (uid) => {
    try {
      const q = query(collection(db, "students_progress"), where("user_id", "==", uid));
      const querySnapshot = await getDocs(q);
      const historyData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      historyData.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setHistory(historyData);
    } catch (err) { console.error("History fetch error:", err); }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isRegistering) await createUserWithEmailAndPassword(auth, authEmail, authPassword);
      else await signInWithEmailAndPassword(auth, authEmail, authPassword);
    } catch (err) { setAuthError(err.message.replace("Firebase: ", "")); }
  };

  const handleLogout = async () => await signOut(auth);

  const handleFileUpload = (e) => {
    setFile(e.target.files[0]);
    setErrorMsg(""); setSaveStatus("");
  };

  const fileToGenerativePart = async (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve({ inlineData: { data: reader.result.split(',')[1], mimeType: file.type } });
      reader.readAsDataURL(file);
    });
  };

  const readCSVText = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const analyzePaper = async () => {
    if (!file) return setErrorMsg("❄️ Please upload an evaluated answer sheet (Image, CSV, or PDF).");
    if (!apiKey) return setErrorMsg("❄️ API Key is missing.");

    setLoading(true); setResults(null); setErrorMsg(""); setSaveStatus("");
    
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const prompt = `
        You are an expert educational AI. Analyze the uploaded evaluated answer sheet.
        Identify the exact core concepts the student misunderstood.
        
        STRICT RULES FOR OUTPUT:
        1. DO NOT use markdown formatting. Use pure plain text.
        2. Keep all sentences extremely short, crisp, and professional.
        3. Return the result STRICTLY as a JSON object with this exact structure:
        {
          "weak_concepts": ["Short concept 1", "Short concept 2"],
          "explanation": ["Short point 1 explaining the exact mistake.", "Short point 2 explaining why it matters."],
          "study_plan": [
            { "day": "Day 1", "task": "Short, actionable morning task. Short afternoon task." },
            { "day": "Day 2", "task": "Short, actionable morning task. Short afternoon task." }
          ],
          "recommended_resources": ["Specific Topic 1", "Specific Topic 2"]
        }
      `;

      let aiInput = [];
      if (file.name.endsWith('.csv') || file.type === 'text/csv') {
        const csvText = await readCSVText(file);
        aiInput = [prompt, `Here is the CSV data:\n\n${csvText}`];
      } else {
        const imagePart = await fileToGenerativePart(file);
        aiInput = [prompt, imagePart];
      }

      const result = await model.generateContent(aiInput);
      let responseText = result.response.text().trim();
      responseText = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
      const parsedData = JSON.parse(responseText);
      setResults(parsedData);

      try {
        await addDoc(collection(db, "students_progress"), {
          user_id: user.uid,
          user_email: user.email,
          weak_concepts: parsedData.weak_concepts,
          timestamp: serverTimestamp()
        });
        setSaveStatus("Success");
        fetchHistory(user.uid); 
      } catch (dbError) {
        setSaveStatus("Failed");
      }
    } catch (error) {
      setErrorMsg("❄️ Error analyzing paper. Make sure the file is clear.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // CUSTOM CSS & ANIMATED BACKGROUND COMPONENT
  // ==========================================
  const animationStyles = `
    @keyframes floatUp {
      0% { transform: translateY(0) rotate(0deg); opacity: 0; }
      20% { opacity: 0.8; }
      80% { opacity: 0.8; }
      100% { transform: translateY(-120vh) rotate(360deg); opacity: 0; }
    }
    .moving-obj {
      position: absolute;
      bottom: -100px; /* Start completely hidden below the screen */
      background: rgba(184, 227, 233, 0.2); 
      backdrop-filter: blur(4px); 
      border: 1px solid rgba(184, 227, 233, 0.6); 
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
      animation: floatUp linear infinite;
      animation-fill-mode: both; /* Prevents shapes from appearing before animation starts */
    }
    /* SMALL OBJECT SIZES */
    .obj-1 { left: 5%; width: 20px; height: 20px; animation-duration: 18s; animation-delay: 0s; }
    .obj-2 { left: 20%; width: 35px; height: 35px; animation-duration: 25s; animation-delay: 2s; border-radius: 50%; }
    .obj-3 { left: 35%; width: 15px; height: 15px; animation-duration: 15s; animation-delay: 5s; }
    .obj-4 { left: 55%; width: 40px; height: 40px; animation-duration: 22s; animation-delay: 1s; }
    .obj-5 { left: 70%; width: 25px; height: 25px; animation-duration: 28s; animation-delay: 6s; border-radius: 50%; }
    .obj-6 { left: 85%; width: 18px; height: 18px; animation-duration: 19s; animation-delay: 3s; }
    .obj-7 { left: 15%; width: 30px; height: 30px; animation-duration: 24s; animation-delay: 8s; border-radius: 50%; }
    .obj-8 { left: 45%; width: 22px; height: 22px; animation-duration: 16s; animation-delay: 10s; }
    .obj-9 { left: 65%; width: 38px; height: 38px; animation-duration: 26s; animation-delay: 4s; }
    .obj-10 { left: 90%; width: 28px; height: 28px; animation-duration: 20s; animation-delay: 12s; border-radius: 50%; }
  `;

  const AnimatedBackground = () => (
    <>
      <style>{animationStyles}</style>
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0 fixed">
        {/* Soft Background Glows */}
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#4F7C82] rounded-full filter blur-[150px] opacity-30"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-[#93B1B5] rounded-full filter blur-[150px] opacity-20"></div>

        {/* Small Floating Objects */}
        <div className="moving-obj obj-1"></div>
        <div className="moving-obj obj-2"></div>
        <div className="moving-obj obj-3"></div>
        <div className="moving-obj obj-4"></div>
        <div className="moving-obj obj-5"></div>
        <div className="moving-obj obj-6"></div>
        <div className="moving-obj obj-7"></div>
        <div className="moving-obj obj-8"></div>
        <div className="moving-obj obj-9"></div>
        <div className="moving-obj obj-10"></div>
      </div>
    </>
  );

  // ==========================================
  // LOGIN UI
  // ==========================================
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B2E33] flex flex-col items-center justify-between p-6 font-sans relative overflow-hidden selection:bg-white selection:text-[#0B2E33]">
        
        <AnimatedBackground />

        <div className="flex-1"></div>

        <div className="w-full max-w-[420px] bg-[#B8E3E9] p-10 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative z-10 transition-transform duration-500 hover:scale-[1.01]">
          <div className="text-center mb-10">
            <div className="inline-flex p-4 bg-white/60 text-[#0B2E33] rounded-3xl mb-4 shadow-sm border border-white">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
            </div>
            <h1 className="text-3xl font-extrabold text-[#0B2E33] tracking-tight pb-1">Exam AI</h1>
            <p className="text-[#4F7C82] font-semibold mt-1 text-sm">Precision Study Analytics</p>
          </div>

          {authError && (
            <div className="bg-red-100 text-red-600 px-4 py-3 rounded-xl text-sm mb-6 border border-red-200 font-medium text-center">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-[#0B2E33] mb-1.5 ml-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0B2E33]"></span> Email ID
              </label>
              <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full px-5 py-3.5 bg-white/70 border border-white focus:border-[#4F7C82] focus:bg-white rounded-2xl focus:outline-none focus:ring-4 focus:ring-white/50 transition-all text-[#0B2E33] placeholder-[#4F7C82]/70 font-medium"
                placeholder="student@tce.edu" />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0B2E33] mb-1.5 ml-1 flex items-center gap-1.5">
                 <span className="w-1.5 h-1.5 rounded-full bg-[#0B2E33]"></span> Password
              </label>
              <input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full px-5 py-3.5 bg-white/70 border border-white focus:border-[#4F7C82] focus:bg-white rounded-2xl focus:outline-none focus:ring-4 focus:ring-white/50 transition-all text-[#0B2E33] placeholder-[#4F7C82]/70 font-medium"
                placeholder="••••••••" />
            </div>
            <button type="submit" className="w-full bg-gradient-to-r from-[#4F7C82] to-[#0B2E33] text-white font-black text-lg py-4 rounded-2xl hover:opacity-90 transition-all shadow-lg active:scale-[0.98] mt-3">
              {isRegistering ? "Create Account" : "Access Portal"}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-[#4F7C82]/20 pt-6">
            <button onClick={() => { setIsRegistering(!isRegistering); setAuthError(""); }} className="text-sm text-[#4F7C82] hover:text-[#0B2E33] font-bold transition-colors">
              {isRegistering ? "Already have an account? Login here" : "New here? Sign up for free"}
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-end justify-center pb-4 relative z-10 w-full mt-10">
          <p className="text-sm text-[#4F7C82] font-medium tracking-wide">
            © {new Date().getFullYear()} ExamAI • Built with <span className="text-[#B8E3E9]">❄️</span> for Students
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // DASHBOARD UI
  // ==========================================
  return (
    <div className="min-h-screen bg-[#0B2E33] font-sans text-white relative overflow-hidden selection:bg-white selection:text-[#0B2E33] flex flex-col">
      
      <AnimatedBackground />

      <nav className="bg-[#0B2E33]/80 backdrop-blur-xl border-b border-[#4F7C82]/30 sticky top-0 z-50 shadow-md relative">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-[#B8E3E9] text-[#0B2E33] w-10 h-10 rounded-2xl flex items-center justify-center shadow-[0_0_15px_rgba(184,227,233,0.3)] font-bold text-lg">
              ❄️
            </div>
            <span className="font-extrabold text-xl tracking-tight text-white">
              ExamAI
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right bg-[#B8E3E9]/10 px-4 py-1.5 rounded-xl border border-[#4F7C82]/30">
              <p className="text-[10px] font-bold text-[#B8E3E9] uppercase tracking-widest leading-none">Portal</p>
              <p className="text-sm font-semibold text-white">{user.email}</p>
            </div>
            <button onClick={handleLogout} className="bg-red-500/10 text-red-400 text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-red-500/20 hover:text-red-300 transition-colors border border-red-500/20">
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 mt-12 space-y-12 relative z-10 flex-grow w-full">
        
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#B8E3E9] mb-4 tracking-tight pb-1 leading-tight drop-shadow-lg">
            Analyze. Adapt. Excel.
          </h1>
          <p className="text-lg text-[#93B1B5] font-medium leading-relaxed max-w-xl mx-auto">
            Upload your evaluated answer sheet. Let our AI find your learning gaps and craft a precise, effective study plan.
          </p>
        </div>

        <div className="bg-[#B8E3E9] p-2 rounded-[2.5rem] shadow-2xl max-w-3xl mx-auto transition-transform hover:scale-[1.005]">
          <div className="border-2 border-dashed border-[#4F7C82]/50 hover:border-[#0B2E33] bg-white/40 transition-colors rounded-[2rem] p-8 sm:p-12 text-center relative overflow-hidden group">
            
            {errorMsg && (
              <div className="absolute top-4 left-4 right-4 bg-red-100 text-red-600 text-sm font-semibold p-3 rounded-lg border border-red-200 shadow-sm z-10 text-center">
                {errorMsg}
              </div>
            )}
            
            <div className="relative mx-auto w-20 h-20 bg-white/80 rounded-full shadow-sm border border-white flex items-center justify-center mb-6 text-[#0B2E33] group-hover:scale-105 transition-all duration-500">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
            </div>
            
            <input type="file" accept="image/*,.csv,.pdf" onChange={handleFileUpload}
              className="relative block w-full text-sm text-[#0B2E33] file:mr-4 file:py-3 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[#0B2E33] file:text-[#B8E3E9] file:shadow-sm hover:file:bg-[#4F7C82] cursor-pointer mb-8 mx-auto max-w-sm transition-all"
            />
            
            <button onClick={analyzePaper} disabled={loading}
              className={`relative px-12 py-4 rounded-full font-bold text-lg transition-all w-full sm:w-auto shadow-lg ${loading ? 'bg-[#93B1B5] text-[#0B2E33] cursor-wait shadow-none' : 'bg-gradient-to-r from-[#4F7C82] to-[#0B2E33] text-white hover:opacity-90 hover:-translate-y-1'}`}>
              {loading ? "❄️ Analyzing Paper..." : "Analyze Performance 🚀"}
            </button>
          </div>
        </div>

        {results && (
          <div className="animate-fade-in-up space-y-6">
            <div className="flex items-center justify-between px-2">
              <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
                <span className="text-[#0B2E33] bg-[#B8E3E9] p-2 rounded-xl shadow-[0_0_10px_rgba(184,227,233,0.3)]">📊</span> Analysis Report
              </h2>
              {saveStatus === "Success" && <span className="bg-[#B8E3E9] text-[#0B2E33] text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm">❄️ Saved to Tracker</span>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-6 md:col-span-1">
                <div className="bg-[#B8E3E9] p-7 rounded-3xl shadow-lg transition-all border border-white">
                  <h3 className="font-extrabold text-[#0B2E33] flex items-center gap-2 mb-5">
                    <span className="bg-red-100 text-red-500 w-8 h-8 rounded-xl flex items-center justify-center shadow-sm">🎯</span>
                    Weak Concepts
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    {results.weak_concepts.map((c, i) => (
                      <span key={i} className="bg-[#0B2E33] text-[#B8E3E9] px-4 py-2 rounded-xl text-sm font-bold shadow-sm">{c}</span>
                    ))}
                  </div>
                </div>

                <div className="bg-[#B8E3E9] p-7 rounded-3xl shadow-lg transition-all border border-white">
                  <h3 className="font-extrabold text-[#0B2E33] flex items-center gap-2 mb-5">
                    <span className="bg-white text-[#4F7C82] w-8 h-8 rounded-xl flex items-center justify-center shadow-sm">📚</span>
                    Study Topics
                  </h3>
                  <ul className="space-y-3.5">
                    {results.recommended_resources.map((r, i) => (
                      <li key={i} className="text-sm font-bold text-[#0B2E33] flex items-center gap-3 bg-white/60 px-3.5 py-2.5 rounded-xl border border-white shadow-sm">
                        <span className="text-[#4F7C82]">✦</span> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-6 md:col-span-2">
                <div className="bg-[#B8E3E9] border border-white p-7 rounded-3xl shadow-xl">
                  <h3 className="font-extrabold text-[#0B2E33] flex items-center gap-2 mb-5">
                    <span className="bg-[#0B2E33] text-[#B8E3E9] w-9 h-9 rounded-2xl flex items-center justify-center shadow-sm">💡</span>
                    Diagnostic Breakdown
                  </h3>
                  <ul className="space-y-3.5">
                    {Array.isArray(results.explanation) 
                      ? results.explanation.map((p, i) => <li key={i} className="text-sm text-[#0B2E33] leading-relaxed font-semibold flex items-start gap-3 bg-white/50 p-4 rounded-2xl border border-white shadow-sm"><span className="text-[#4F7C82] font-black mt-0.5">{i+1}.</span> {p}</li>)
                      : <p className="text-sm text-[#0B2E33] leading-relaxed font-semibold bg-white/50 p-4 rounded-2xl border border-white shadow-sm">{results.explanation}</p>}
                  </ul>
                </div>

                <div className="bg-[#B8E3E9] p-7 rounded-3xl shadow-lg transition-all border border-white">
                  <h3 className="font-extrabold text-[#0B2E33] flex items-center gap-3 mb-6">
                    <span className="bg-white text-[#4F7C82] w-9 h-9 rounded-2xl flex items-center justify-center shadow-sm">📅</span>
                    48-Hour Action Plan
                  </h3>
                  <div className="space-y-4">
                    {results.study_plan.map((plan, i) => (
                      <div key={i} className="flex flex-col sm:flex-row gap-4 p-5 rounded-2xl bg-white/70 border border-white shadow-sm hover:bg-white transition-colors">
                        <div className="sm:w-28 shrink-0">
                          <span className="inline-block px-4 py-1.5 bg-[#0B2E33] text-[#B8E3E9] text-xs font-extrabold rounded-xl shadow-sm whitespace-nowrap">{plan.day}</span>
                        </div>
                        <p className="text-sm text-[#0B2E33] font-semibold leading-relaxed">{plan.task}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {history.length > 0 && (
          <div className="pt-8 relative z-10">
            <h2 className="text-2xl font-extrabold text-[#0B2E33] mb-6 flex items-center gap-3 bg-[#B8E3E9] w-max px-6 py-2.5 rounded-2xl shadow-sm border border-white">
              <span className="text-[#4F7C82]">⏳</span> Revision History
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {history.map((record, index) => (
                <div key={record.id || index} className="p-6 rounded-3xl border border-white bg-[#B8E3E9] shadow-md hover:shadow-xl transition-all group relative overflow-hidden hover:-translate-y-1">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-[#4F7C82] transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
                  
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] font-extrabold text-[#B8E3E9] uppercase tracking-widest bg-[#0B2E33] px-2.5 py-1 rounded-md">Attempt {history.length - index}</span>
                    <span className="text-[#4F7C82]">❄️</span>
                  </div>
                  <p className="text-[#0B2E33] font-extrabold text-sm leading-snug line-clamp-2">
                    {record.weak_concepts?.join(" • ") || "Unknown"}
                  </p>
                  <p className="text-xs text-[#4F7C82] font-bold mt-4 flex items-center gap-1.5">
                    <span>🕒</span> {record.timestamp ? new Date(record.timestamp.seconds * 1000).toLocaleDateString() : 'Recent'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      <footer className="mt-20 border-t border-[#4F7C82]/30 bg-[#0B2E33]/80 backdrop-blur-md pt-8 pb-10 text-center relative z-10 w-full">
        <p className="text-[#B8E3E9] text-sm font-bold tracking-wide">
          ExamAI © {new Date().getFullYear()} • Powered by <span className="text-white">Gemini AI</span>
        </p>
        <p className="text-[#4F7C82] text-xs mt-2 font-medium">
          Built for Precision Study Analytics
        </p>
      </footer>

    </div>
  );
}

export default App;
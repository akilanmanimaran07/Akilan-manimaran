import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Loader2, CheckCircle2, AlertCircle, Download, Camera, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { diagnoseLeaf, DiagnosisResult } from '../lib/gemini';
import { generateDiagnosisPDF } from '../lib/pdfUtils';

export interface LeafDiagnosisProps {
  onDiagnosisComplete?: (result: DiagnosisResult) => void;
}

export const LeafDiagnosis: React.FC<LeafDiagnosisProps> = ({ onDiagnosisComplete }) => {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Camera access denied", err);
      setError("Camera access denied. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setImage(dataUrl);
        stopCamera();
        setResult(null);
      }
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImage(reader.result as string);
        setResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
    disabled: isCameraActive
  });

  const handleDiagnose = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    try {
      const diagnosis = await diagnoseLeaf(image);
      setResult(diagnosis);
      if (onDiagnosisComplete) {
        onDiagnosisComplete(diagnosis);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to analyze the image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-slate-900">Leaf Disease Diagnosis</h2>
        <p className="text-slate-500">Upload or capture a photo of the affected leaf for instant analysis.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="space-y-4">
          <div
            {...getRootProps()}
            className={`relative border-2 border-dashed rounded-2xl p-4 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[350px] overflow-hidden ${
              isDragActive ? 'border-green-500 bg-green-50' : 'border-slate-300 hover:border-green-400 bg-white'
            }`}
          >
            <input {...getInputProps()} />
            
            {isCameraActive ? (
              <div className="absolute inset-0 bg-black flex flex-col items-center justify-center z-10">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <div className="absolute bottom-6 flex gap-4">
                  <button 
                    onClick={(e) => { e.stopPropagation(); capturePhoto(); }}
                    className="bg-white text-slate-900 p-4 rounded-full shadow-xl hover:scale-110 transition-transform"
                  >
                    <Camera className="w-8 h-8" />
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); stopCamera(); }}
                    className="bg-red-500 text-white p-4 rounded-full shadow-xl hover:scale-110 transition-transform"
                  >
                    <X className="w-8 h-8" />
                  </button>
                </div>
              </div>
            ) : image ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <img src={image} alt="Preview" className="max-h-[300px] rounded-lg shadow-sm object-contain" />
                <button 
                  onClick={(e) => { e.stopPropagation(); setImage(null); }}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full shadow-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="bg-green-100 p-4 rounded-full inline-block">
                  <Upload className="w-8 h-8 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-slate-700">Drag & drop leaf image here</p>
                  <p className="text-sm text-slate-400">or click to select file</p>
                </div>
                <div className="pt-4">
                  <button 
                    onClick={(e) => { e.stopPropagation(); startCamera(); }}
                    className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl transition-colors mx-auto"
                  >
                    <Camera className="w-5 h-5" />
                    Use Camera
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <canvas ref={canvasRef} className="hidden" />

          <button
            onClick={handleDiagnose}
            disabled={!image || loading || isCameraActive}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-green-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Analyzing Leaf...
              </>
            ) : (
              <>
                <FileText className="w-5 h-5" />
                Diagnose Problem
              </>
            )}
          </button>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 border border-red-100">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}
        </div>

        {/* Results Section */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 min-h-[400px]">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-900">{result.diseaseName}</h3>
                    <p className="text-sm font-medium text-green-600 italic">
                      {result.leafName} ({result.biologicalName})
                    </p>
                  </div>
                  <button
                    onClick={() => generateDiagnosisPDF(result, image!)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-slate-600"
                    title="Download PDF Report"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <section>
                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Problem Details</h4>
                    <p className="text-slate-700 leading-relaxed">{result.details}</p>
                  </section>

                  <section>
                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Causes</h4>
                    <p className="text-slate-700 leading-relaxed">{result.causes}</p>
                  </section>

                  <section>
                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Recovery Period</h4>
                    <div className="bg-amber-50 text-amber-800 px-4 py-3 rounded-xl border border-amber-100 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-amber-600" />
                      <p className="font-medium">{result.recoveryTime}</p>
                    </div>
                  </section>

                  <div className="grid grid-cols-1 gap-4">
                    <section className="bg-green-50 p-4 rounded-xl border border-green-100">
                      <h4 className="text-sm font-bold text-green-700 uppercase tracking-wider mb-2">Organic Solutions</h4>
                      <ul className="list-disc list-inside text-sm text-green-800 space-y-1">
                        {result.solutions.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </section>

                    <section className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <h4 className="text-sm font-bold text-blue-700 uppercase tracking-wider mb-2">Chemical Solutions</h4>
                      <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
                        {result.chemicalSolutions.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </section>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 text-slate-400">
                <div className="bg-slate-50 p-6 rounded-full">
                  <CheckCircle2 className="w-12 h-12 opacity-20" />
                </div>
                <p>Diagnosis results will appear here after analysis.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

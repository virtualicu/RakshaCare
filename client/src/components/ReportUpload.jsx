import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAuthHeaders } from '../utils/authToken';
import { Upload, File, FileText, Image as ImageIcon, CheckCircle, X, Loader } from 'lucide-react';

const ReportUpload = ({ patientId }) => {
    const { user } = useAuth();
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [notes, setNotes] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const fileInputRef = useRef(null);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
    const finalPatientId = patientId || user?._id;

    useEffect(() => {
        const fetchFiles = async () => {
            if (!finalPatientId) return;
            try {
                const res = await fetch(`${API_URL}/api/files/${finalPatientId}`, {
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    setFiles(data);
                }
            } catch (err) {
                console.error('Error fetching files:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchFiles();
    }, [finalPatientId]);

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('patientId', finalPatientId);
        formData.append('notes', notes);

        setUploading(true);
        try {
            const res = await fetch(`${API_URL}/api/files/upload`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: formData
            });

            if (res.ok) {
                const newFile = await res.json();
                setFiles([newFile, ...files]);
                setSelectedFile(null);
                setNotes('');
                if (fileInputRef.current) fileInputRef.current.value = '';
                alert("File uploaded successfully.");
            } else {
                alert("Upload failed.");
            }
        } catch (err) {
            console.error("Upload error:", err);
            alert("An error occurred during upload.");
        } finally {
            setUploading(false);
        }
    };

    const getIcon = (type) => {
        if (type.includes('image')) return <ImageIcon className="text-[#34495E]" size={24} />;
        if (type.includes('pdf')) return <FileText className="text-red-500" size={24} />;
        return <File className="text-slate-500" size={24} />;
    };

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
            <div className="bg-white p-7 rounded-[18px] border border-[#34495E]/10 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Medical <span className="text-[#34495E]">Records</span></h1>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2 hover:text-[#34495E] transition-colors">Lab Results & Imaging</p>
                </div>
                <div className="p-4 bg-[#DCECF5] rounded-2xl flex items-center justify-center text-[#34495E]">
                    <Upload size={32} />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Upload Form */}
                <div className="md:col-span-1 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col gap-6 h-fit">
                    <h2 className="text-lg font-bold text-slate-800 tracking-tight">Upload Document</h2>
                    <form onSubmit={handleUpload} className="flex flex-col gap-4">
                        <div 
                            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${selectedFile ? 'border-[#34495E] bg-[#DCECF5]' : 'border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                onChange={handleFileSelect} 
                                accept="image/jpeg,image/png,application/pdf"
                            />
                            {selectedFile ? (
                                <div className="flex flex-col items-center gap-2">
                                    <CheckCircle size={32} className="text-[#34495E]" />
                                    <p className="text-sm font-bold text-[#34495E] break-all">{selectedFile.name}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2">
                                    <Upload size={32} className="text-slate-400" />
                                    <p className="text-xs font-bold text-slate-800">Click to select</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">PDF, JPG, PNG up to 10MB</p>
                                </div>
                            )}
                        </div>

                        {selectedFile && (
                            <textarea 
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add notes (optional)..."
                                className="w-full bg-slate-50 text-sm font-medium border border-slate-200 rounded-xl p-4 outline-none focus:border-[#34495E] transition-colors resize-none h-24 placeholder:text-slate-400"
                            />
                        )}

                        <button 
                            type="submit" 
                            disabled={!selectedFile || uploading}
                            className={`w-full py-4 rounded-xl text-white font-bold text-xs uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 ${selectedFile && !uploading ? 'bg-[#34495E] hover:bg-blue-600 shadow-blue-100' : 'bg-slate-300 cursor-not-allowed'}`}
                        >
                            {uploading ? <Loader size={16} className="animate-spin" /> : 'Upload File'}
                        </button>
                    </form>
                </div>

                {/* File List */}
                <div className="md:col-span-2 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-800 tracking-tight mb-6">Uploaded Files</h2>
                    {loading ? (
                        <div className="p-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Loading files...</div>
                    ) : files.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 border border-slate-100 border-dashed rounded-2xl bg-slate-50">
                            <File size={40} className="mx-auto mb-3 opacity-30" />
                            <p className="font-bold text-xs">No files uploaded yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {files.map(f => (
                                <div key={f._id} className="p-4 border border-slate-100 rounded-2xl hover:border-[#34495E]/10 hover:shadow-sm transition-all flex items-start gap-4 group bg-slate-50 hover:bg-white">
                                    <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:bg-[#DCECF5] transition-colors">
                                        {getIcon(f.fileType)}
                                    </div>
                                    <div className="flex-1 overflow-hidden">
                                        <h3 className="text-sm font-bold text-slate-800 truncate" title={f.originalName}>{f.originalName}</h3>
                                        <div className="flex gap-4 mt-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{new Date(f.createdAt).toLocaleDateString()}</p>
                                        </div>
                                        {f.notes && <p className="text-xs text-slate-600 mt-2 font-medium bg-slate-100/50 p-2 rounded-lg">{f.notes}</p>}
                                    </div>
                                    <a 
                                        href={`${API_URL}${f.url}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="px-4 py-2 bg-white text-[#34495E] border border-[#34495E]/20 text-xs font-bold rounded-lg hover:bg-[#DCECF5] transition-colors"
                                    >
                                        View
                                    </a>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReportUpload;

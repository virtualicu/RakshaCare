import MedicalFile from '../models/medicalFileModel.js';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

// Ensure uploads dir exists
const dir = './uploads';
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

export const upload = multer({
    storage,
    limits: { fileSize: 10000000 } // 10MB limit
}).single('file');

export const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Please upload a file' });
        }

        const { patientId, notes } = req.body;
        const finalPatientId = patientId && patientId !== 'undefined' ? patientId : req.user._id;

        const medicalFile = await MedicalFile.create({
            patient: finalPatientId,
            filename: req.file.filename,
            originalName: req.file.originalname,
            fileType: req.file.mimetype,
            url: `/uploads/${req.file.filename}`,
            uploadedBy: req.user._id,
            notes: notes || ''
        });

        res.status(201).json(medicalFile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getFiles = async (req, res) => {
    try {
        const { patientId } = req.params;
        const files = await MedicalFile.find({ patient: patientId }).sort({ createdAt: -1 });
        res.json(files);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

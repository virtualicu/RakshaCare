import Joi from 'joi';

const validate = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
        const errors = error.details.map((detail) => detail.message);
        return res.status(400).json({ message: 'Validation Error', errors });
    }
    next();
};

export const patientSchema = Joi.object({
    name: Joi.string().required().messages({ 'any.required': 'Name is required' }),
    age: Joi.number().min(0).max(120).required().messages({ 'any.required': 'Age is required' }),
    gender: Joi.string().valid('Male', 'Female', 'Other').required(),
    diagnosis: Joi.string().required(),
    bedNumber: Joi.string().required(),
    status: Joi.string().valid('Stable', 'Critical', 'Recovering').default('Stable'),
    primaryDoctor: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
    user: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
    email: Joi.string().email().optional()
});

export const updatePatientSchema = Joi.object({
    status: Joi.string().valid('Stable', 'Critical', 'Recovering'),
    diagnosis: Joi.string(),
    bedNumber: Joi.string()
}).min(1);

export default validate;

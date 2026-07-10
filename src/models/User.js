import mongoose from "mongoose";
//import { lowercase, required, trim } from "zod/mini";
const userSchema= new mongoose.Schema({
    name:{
        type: String,
        required: true,
        trim: true
    },
    email:{
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password:{
        type: String,
        required: true,

    }
},
    {timestamps: true}
);

export default mongoose.model('User', userSchema);

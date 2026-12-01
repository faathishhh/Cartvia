import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },

        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "products",
            required: true,
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 1000,
        },

        isVisible: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);


// Prevent the same user from reviewing the same product twice
reviewSchema.index(
    { user: 1, product: 1 },
    { unique: true }
);


const Review = mongoose.model("reviews", reviewSchema);

export default Review;
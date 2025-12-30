import mongoose, { Schema } from "mongoose";

const ProblemSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
    },

    tags: {
      type: String, 
      enum: [
        "Arrays",
        "LinkedList",
        "Dynamic Programming",
        "Graph",
        "Tree",
        "Hashmap",
        "Binary Search",
      ],
      required: true,
    },

    VisibleTestCases: [
      {
        input: {
          type: String,
          required: true,
        },
        output: {
          type: String,
          required: true,
        },
        explanation: {
          type: String,
          required: true,
        },
      },
    ],

    HiddenTestCases: [
      {
        input: {
          type: String,
          required: true,
        },
        output: {
          type: String,
          required: true,
        },
      },
    ],

    startCode: [
      {
        language: {
          type: String,
          required: true,
        },
        InitialCode: {
          type: String,
          required: true,
        },
      },
    ],

    ProblemCreater: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    refreencesolution: [
      {
        language: {
          type: String,
          required: true,
        },
        InitialCode: {
          type: String,
          required: true,
        },
      },
    ],
  },
  {
    timestamps: true, 
  }
);

const Problem = mongoose.model("Problem", ProblemSchema);

export default Problem;
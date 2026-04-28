const express = require("express");
const cors = require("cors");
const multer = require("multer");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/", (req, res) => {
  res.json({ message: "StudySnap backend werkt" });
});

app.get("/test-ai", async (req, res) => {
  try {
    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: "Explain photosynthesis in 3 sentences for a student.",
    });

    res.json({
      result: response.output_text,
    });
  } catch (error) {
    console.error("AI test error:", error);
    res.status(500).json({
      error: "AI test failed",
      details: error.message,
    });
  }
});

app.post("/api/summary", upload.single("image"), async (req, res) => {
  try {
    const imageFile = req.file;

    if (!imageFile) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const base64Image = imageFile.buffer.toString("base64");
    const dataUrl = `data:${imageFile.mimetype};base64,${base64Image}`;

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `
You are StudySnap, an AI study assistant.

Read the handwritten or typed notes in the image.
Return ONLY valid JSON in this exact format:

{
  "title": "Short subject title",
  "keyConcepts": ["concept 1", "concept 2", "concept 3"],
  "quickSummary": "Clear study summary in simple language.",
  "importantTerms": ["term 1", "term 2", "term 3"],
  "flashcards": [
    { "q": "Question?", "a": "Answer." }
  ],
  "quiz": [
    {
      "q": "Question?",
      "options": ["A", "B", "C"],
      "correct": "A"
    }
  ]
}

Make 5 flashcards and 5 quiz questions.
Keep it useful for students.
              `,
            },
            {
              type: "input_image",
              image_url: dataUrl,
            },
          ],
        },
      ],
    });

    const text = response.output_text;
    const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const json = JSON.parse(cleaned);

    res.json(json);
  } catch (error) {
    console.error("AI summary error:", error);

    res.status(500).json({
      error: "AI summary failed",
      details: error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`StudySnap backend running on port ${PORT}`);
});
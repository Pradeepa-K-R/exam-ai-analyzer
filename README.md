# 🎓 ExamAI - Precision Study Analytics

## 🚀 Project Overview
ExamAI is an intelligent, automated educational gap-finder. Instead of just giving students a final score, it analyzes evaluated answer sheets (Images/PDFs/CSVs) to pinpoint specific conceptual weaknesses and generates a personalized 48-hour action plan. 

**🔗 Original hosted demo:** [ExamAI on Hugging Face](https://pradeepa28-exam-ai-analyzer.hf.space)

> Deployment status: the original hosted URL could not be verified during the latest review. Run locally using the repository's Vite setup; do not upload real student answer sheets to a demonstration instance.

---

## 🛠️ Vibe Coding Ecosystem (>5 GenAI Tools Used)
To accelerate development, ensure high code quality, and deploy seamlessly, we utilized a modern AI-driven workflow:
1. **Google Gemini 2.5 Flash:** Core Backend AI Engine used for deep context analysis and structured JSON generation.
2. **ChatGPT (GPT-4o):** Acted as an AI pair programmer for React component structuring and state management.
3. **Claude 3.5 Sonnet:** Utilized for debugging complex Vite build issues and Firebase logic integration.
4. **v0 by Vercel:** Prototyped the initial Glassmorphism-inspired UI/UX design and Tailwind CSS layout.
5. **Hugging Face Spaces:** Handled seamless, zero-config cloud deployment for the live web application.

---

## ⚙️ Core Features & Production Add-Ons
Based on the prototype, we integrated the following add-on features for a fully working production solution:
* **AI Diagnostics Engine:** Extracts text, identifies weak concepts, and explains the logical errors.
* **Add-on 1: Secure Authentication:** Multi-user login system using **Firebase Authentication**.
* **Add-on 2: Revision History Tracker:** Cloud database using **Firebase Firestore** to save past test results and track student progress over time.
* **Smart UI/UX:** Responsive, interactive dashboard with animated transitions.

---

## 🏗️ Technical Workflow & Architecture
1. **Data Ingestion:** User uploads a graded paper (Image/Document).
2. **Preprocessing:** The app reads the file and prepares it for API transmission.
3. **AI Processing:** Gemini API analyzes the context, identifying correct answers vs. student mistakes.
4. **Insight Generation:** The backend formats the data into Weak Concepts, Diagnostic Breakdown, and an Action Plan.
5. **Data Persistence:** Results are pushed to Firebase to maintain the user's learning streak and history.

---

## 💻 Tech Stack
* **Frontend:** React.js, Vite, Tailwind CSS
* **Backend/Database:** Firebase Auth, Cloud Firestore
* **AI Core:** Google Gemini API
* **Deployment:** Hugging Face Spaces

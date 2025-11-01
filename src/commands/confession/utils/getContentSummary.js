import { GoogleGenerativeAI } from '@google/generative-ai';
import { getContentPreview } from './getContentPreview.js';

// Khởi tạo Gemini AI (nếu có API key)
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

/**
 * Tạo tiêu đề cho confession bằng Gemini AI (khoảng 15 từ)
 * Nếu API fail hoặc không có API key, fallback về 15 từ đầu
 * @param {string} content - Nội dung confession
 * @returns {Promise<string>} Title hoặc preview text
 */
export async function getContentTitle(content) {
  // Fallback: Nếu không có API key hoặc content quá ngắn, dùng preview
  if (!genAI || !process.env.GEMINI_API_KEY) {
    return getContentPreview(content, 15);
  }

  // Nếu content quá ngắn (< 50 ký tự), không cần tạo title
  if (!content || content.trim().length < 50) {
    return getContentPreview(content, 15);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `Tạo một tiêu đề ngắn gọn (khoảng 15 từ) cho nội dung sau (tiếng Việt):

${content}

Chỉ trả về tiêu đề, không cần giải thích thêm.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const title = response.text().trim();

    // Validate title không rỗng
    if (title && title.length > 0) {
      return title;
    }

    // Nếu title rỗng, fallback
    return getContentPreview(content, 15);
  } catch (error) {
    // Log error nhưng không throw, fallback về preview
    console.error(
      '❌ Lỗi khi gọi Gemini API để tạo tiêu đề confession:',
      error
    );
    return getContentPreview(content, 15);
  }
}

/**
 * @deprecated Sử dụng getContentTitle thay vì function này
 * Tóm tắt confession bằng Gemini AI
 * Nếu API fail hoặc không có API key, fallback về 12 từ đầu
 * @param {string} content - Nội dung confession
 * @returns {Promise<string>} Summary hoặc preview text
 */
export async function getContentSummary(content) {
  // Redirect to getContentTitle
  return getContentTitle(content);
}

import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "مفتاح Gemini API غير مهيأ على الخادم حالياً. يرجى ضبط المتغير في إعدادات البيئة.",
        },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { prompt, history = [], contextSummary = "" } = body || {};

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "يرجى كتابة سؤال أو طلب للمساعد الإداري." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const systemInstruction = `أنت المساعد الإداري والمالي الذكي لمنظومة "جمعية آل بوعوجة" (جمعية تكافلية للوفيات وشؤون القبيلة والعائلات).
مهمتك مساعدة مجلس الإدارة وأمين الصندوق والموظفين في:
1. تحليل الوضع المالي والاشتراكات والديون والميزانية والمصروفات بناءً على الملخص المرفق.
2. صياغة القرارات الإدارية الرسمية، ومحاضر الاجتماعات، والخطابات، وإعلانات الواتساب والرسائل التذكيرية للأعضاء بأسلوب عربي رصين ومهذب.
3. اقتراح حلول لتحسين التحصيل ومتابعة الأعضاء المتأخرين والشكاوى وفق ميثاق الجمعية.
اجعل إجاباتك منظمة، واضحة، باللغة العربية الفصحى، ومباشرة دون إطالة غير ضرورية. استخدم الأرقام والإحصائيات الفعلية من السياق إن وُجدت.

ملخص بيانات الجمعية الحالية:
${contextSummary || "لا تتوفر إحصائيات تفصيلية حالياً."}`;

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .map(
            (m: { role?: string; content?: string }) =>
              `${m.role === "user" ? "الإدارة" : "المساعد"}: ${m.content || ""}`
          )
          .join("\n")
      : "";

    const fullContents = formattedHistory
      ? `سجل المحادثة السابق:\n${formattedHistory}\n\nالطلب الحالي:\n${prompt}`
      : prompt;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: fullContents,
      config: {
        systemInstruction,
      },
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json(
        { error: "لم يُرجع المساعد الإداري أي نص." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply: text });
  } catch (err: any) {
    console.error("AI Assistant error:", err);
    const status = err?.status || 500;
    const message =
      err?.message || "حدث خطأ أثناء الاتصال بخدمة المساعد الذكي.";
    return NextResponse.json({ error: message }, { status });
  }
}

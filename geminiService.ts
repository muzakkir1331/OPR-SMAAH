import { GoogleGenAI, Type } from "@google/genai";

export interface ProgramContext {
  tajukProgram: string;
  sektor: string;
  anjuran: string;
  tarikhMasa: string;
  tempat: string;
  penglibatan: string;
}

export interface GeneratedProgramContent {
  objektif: string;
  rumusan: string;
  source: 'gemini' | 'local';
}

const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-2.5-flash'] as const;

function getGeminiApiKey(): string {
  const viteKey =
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY || '';
  const processKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  return (viteKey || processKey).trim();
}

function isUsableApiKey(key: string): boolean {
  return Boolean(key && key !== 'PLACEHOLDER_API_KEY' && key !== 'MASUKKAN_KUNCI_API_GEMINI_DI_SINI');
}

function createClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

/**
 * Heuristic enhancement tailored for Malaysian school One Page Reports (OPR)
 * Used as a fallback when Gemini API key is not configured or unavailable.
 */
function localSchoolEnhancer(type: 'objektif' | 'rumusan', text: string): string {
  const cleanedText = text.trim();
  if (!cleanedText) return text;

  if (type === 'objektif') {
    const rawLines = cleanedText
      .split(/\n+/)
      .map(line => line.replace(/^[•\-\d\.\)]\s*/, '').trim())
      .filter(Boolean);

    if (rawLines.length === 0) return text;

    const enhancedLines = rawLines.map((line, idx) => {
      let l = line.trim();
      const lower = l.toLowerCase();

      if (!/^(meningkatkan|memupuk|memberi|mendedahkan|mewujudkan|membina|melahirkan|mengembangkan|mengukuhkan|menggalakkan|melatih)/i.test(l)) {
        if (lower.includes('minat') || lower.includes('seronok') || lower.includes('ceria')) {
          l = `Mewujudkan suasana pembelajaran yang menyeronokkan dan memupuk minat murid terhadap ${l}`;
        } else if (lower.includes('faham') || lower.includes('kuasai') || lower.includes('ilmu') || lower.includes('akademik')) {
          l = `Meningkatkan kefahaman dan tahap penguasaan murid dalam ${l}`;
        } else if (lower.includes('kritis') || lower.includes('fikir') || lower.includes('logik') || lower.includes('sains')) {
          l = `Menggalakkan daya pemikiran kritis, analitikal dan kreatif dalam kalangan murid melalui ${l}`;
        } else if (lower.includes('kerjasama') || lower.includes('pasukan') || lower.includes('bantu')) {
          l = `Memupuk semangat kerjasama berpasukan dan nilai-nilai murni dalam kalangan murid semasa ${l}`;
        } else if (lower.includes('disiplin') || lower.includes('sahsiah') || lower.includes('akhlak')) {
          l = `Membentuk sahsiah diri, disiplin dan jati diri murid yang terpuji selaras dengan ${l}`;
        } else {
          const prefixes = [
            'Meningkatkan kemahiran dan pengetahuan murid mengenai',
            'Memberikan pendedahan yang menyeluruh dan praktikal tentang',
            'Memupuk potensi dan bakat murid dalam',
          ];
          l = `${prefixes[idx % prefixes.length]} ${l.charAt(0).toLowerCase() + l.slice(1)}`;
        }
      }

      l = l.charAt(0).toUpperCase() + l.slice(1);
      if (!l.endsWith('.')) l += '.';
      return l;
    });

    return enhancedLines.join('\n');
  }

  if (type === 'rumusan') {
    const raw = cleanedText.replace(/^[•\-\d\.\)]\s*/, '').trim();
    let formalSummary =
      'Program ini telah berjaya dilaksanakan dengan jayanya serta mendapat kerjasama yang padu daripada semua warga sekolah.';

    if (raw.length > 5) {
      const cleanRaw = raw.charAt(0).toLowerCase() + raw.slice(1);
      formalSummary = `Secara keseluruhannya, program ini telah berjalan dengan amat lancar dan teratur, di mana ${cleanRaw.replace(/\.$/, '')}. Penglibatan aktif para peserta membuktikan bahawa objektif program telah tercapai dengan cemerlang. Disarankan agar aktiviti seumpama ini diteruskan secara berkala bagi mengekalkan kecemerlangan berterusan.`;
    }

    return formalSummary;
  }

  return text;
}

function localProgramGenerator(ctx: ProgramContext): GeneratedProgramContent {
  const tajuk = ctx.tajukProgram.trim() || 'program sekolah ini';
  const anjuran = ctx.anjuran.trim() || 'pihak sekolah';
  const sektor = ctx.sektor.trim() || 'pembangunan murid';

  const objektif = [
    `Memberikan pendedahan dan pengalaman bermakna kepada murid melalui pelaksanaan ${tajuk}.`,
    `Memupuk semangat kerjasama, disiplin dan sahsiah terpuji dalam kalangan warga sekolah di bawah sektor ${sektor}.`,
    `Mengukuhkan kefahaman serta penglibatan aktif peserta dalam aktiviti anjuran ${anjuran}.`,
  ].join('\n');

  const rumusan = `Secara keseluruhannya, ${tajuk} anjuran ${anjuran} telah berjalan dengan lancar dan mencapai objektif yang ditetapkan. Penglibatan aktif serta komitmen tinggi semua peserta dan jawatankuasa pelaksana telah menyumbang kepada kejayaan program ini. Diharapkan program seumpama ini dapat diteruskan secara berkala pada masa akan datang.`;

  return { objektif, rumusan, source: 'local' };
}

/**
 * Generates both Objektif and Rumusan from program metadata using Gemini API (.env.local),
 * with structured JSON output and graceful local fallback if API key is not configured.
 */
export const generateProgramContent = async (
  context: ProgramContext
): Promise<GeneratedProgramContent> => {
  const apiKey = getGeminiApiKey();

  if (!isUsableApiKey(apiKey)) {
    return localProgramGenerator(context);
  }

  const ai = createClient(apiKey);

  const prompt = `Anda ialah pegawai pendidikan di Sekolah Menengah Agama Al-Hasanah, Malaysia.
Berdasarkan maklumat program di bawah, jana DUA bahagian bagi laporan rasmi One Page Report (OPR) KPM dalam Bahasa Melayu yang formal, tepat dan profesional:

- Tajuk Program: ${context.tajukProgram || '-'}
- Sektor: ${context.sektor || '-'}
- Anjuran: ${context.anjuran || '-'}
- Tarikh / Masa: ${context.tarikhMasa || '-'}
- Tempat: ${context.tempat || '-'}
- Penglibatan: ${context.penglibatan || '-'}

Keperluan output JSON:
1. "objektif": array mengandungi 3 hingga 4 ayat objektif SMART yang ringkas, jelas, dan khusus kepada program ini (tanpa nombor atau simbol peluru di hadapan setiap ayat).
2. "rumusan": satu perenggan padat (2 hingga 3 ayat) yang merumuskan pelaksanaan, impak, dan cadangan kesinambungan program.`;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              objektif: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              rumusan: {
                type: Type.STRING,
              },
            },
            required: ['objektif', 'rumusan'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) continue;

      const parsed = JSON.parse(rawText) as { objektif?: string[] | string; rumusan?: string };
      const objektifLines = Array.isArray(parsed.objektif)
        ? parsed.objektif
            .map(item => String(item).replace(/^[•\-\d\.\)]\s*/, '').trim())
            .filter(Boolean)
            .join('\n')
        : typeof parsed.objektif === 'string'
        ? parsed.objektif.trim()
        : '';
      const rumusanText = typeof parsed.rumusan === 'string' ? parsed.rumusan.trim() : '';

      if (objektifLines && rumusanText) {
        return {
          objektif: objektifLines,
          rumusan: rumusanText,
          source: 'gemini',
        };
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`Gemini API (${model}) gagal menjana kandungan:`, msg);
    }
  }

  return localProgramGenerator(context);
};

/**
 * Enhances an existing Objektif or Rumusan field using Gemini API (.env.local),
 * with graceful fallback to formal Malaysian school templates.
 */
export const enhanceContent = async (
  type: 'objektif' | 'rumusan',
  text: string
): Promise<string> => {
  const apiKey = getGeminiApiKey();

  if (!isUsableApiKey(apiKey)) {
    return localSchoolEnhancer(type, text);
  }

  const ai = createClient(apiKey);
  const prompt =
    type === 'objektif'
      ? `Anda adalah seorang pegawai pendidikan profesional di Malaysia.
Tolong murnikan senarai objektif program sekolah berikut supaya menjadi objektif SMART yang formal, kemas, dan berimpak tinggi dalam Bahasa Melayu.
Kekalkan format satu objektif per baris (tanpa sebarang pengenalan, penutup, nombor atau simbol peluru):

"${text}"`
      : `Anda adalah seorang pegawai pendidikan profesional di Malaysia.
Tolong murnikan rumusan laporan program sekolah berikut supaya menjadi satu rumusan yang formal, matang, dan berimpak tinggi mengikut format laporan One Page Report (OPR) KPM dalam Bahasa Melayu:

"${text}"

Berikan hasil dalam satu perenggan yang padat dan jelas.`;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });

      const result = response.text?.trim();
      if (result) {
        return result;
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`Gemini API (${model}) gagal memurnikan teks:`, msg);
    }
  }

  return localSchoolEnhancer(type, text);
};

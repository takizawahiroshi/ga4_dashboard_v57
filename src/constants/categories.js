// カテゴリ定義
// 新しいキーワードを追加するときはここだけ編集する

export const CATEGORIES = {
  tools: {
    label: "ツール別",
    icon: "⚙️",
    keywords: [
      "ChatGPT", "GitHub-Copilot", "Cursor", "Dify", "LangChain",
      "Ollama", "Perplexity", "Windsurf", "n8n", "Bolt",
      "Claude", "Gemini",
    ],
  },
  models: {
    label: "モデル別",
    icon: "🧠",
    keywords: [
      "GPT-4o", "GPT-4", "Claude", "Gemini", "Llama",
      "Mistral", "Phi", "Qwen", "DALL-E", "Stable-Diffusion",
      "Whisper", "Sora",
    ],
  },
  companies: {
    label: "企業別",
    icon: "🏢",
    keywords: [
      "OpenAI", "Anthropic", "Google", "Meta", "Microsoft",
      "Amazon", "Nvidia", "HuggingFace", "Cohere", "Stability-AI",
      "xAI", "Mistral",
    ],
  },
  usecases: {
    label: "用途別",
    icon: "🎯",
    keywords: [
      "RAG", "LLM", "生成AI", "機械学習", "fine-tuning",
      "プロンプトエンジニアリング", "AIエージェント", "画像生成", "自然言語処理", "強化学習",
      "音声認識", "テキスト分類",
    ],
  },
};

export const PALETTE = [
  "#55C500", "#00C8E0", "#FF6B35", "#9B5DE5", "#F72585",
  "#2EC4B6", "#F9C74F", "#4361EE", "#FB5607", "#3A86FF",
  "#E63946", "#8338EC",
];

export const TABS = [
  { key: "summary",   label: "📊 サマリー"    },
  { key: "tools",     label: "⚙️ ツール"      },
  { key: "models",    label: "🧠 モデル"      },
  { key: "companies", label: "🏢 企業"        },
  { key: "usecases",  label: "🎯 用途"        },
  { key: "history",   label: "📅 履歴集計"    },
  { key: "monthly",   label: "📈 月次推移"    },
  { key: "trend",     label: "🗞 週次トレンド" },
];

// 月次推移のデフォルト対象キーワード
export const MONTHLY_DEFAULT_KEYWORDS = [
  "Claude-Code", "GitHub-Copilot", "Cursor", "Windsurf",
  "Devin", "Cline", "Gemini", "ChatGPT",
];

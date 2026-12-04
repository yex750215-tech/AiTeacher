'use strict';

const { createHealthAndChatController } = require('../控制器/健康与对话控制器');
const { createHomeworkController } = require('../控制器/作业批改控制器');
const { createHomeworkFeedbackController } = require('../控制器/作业反馈控制器');
const { createEssayController } = require('../控制器/写作批改控制器');
const { createSpeakingController } = require('../控制器/日常口语控制器');
const { createDseSpeakingController } = require('../控制器/DSE口语控制器');
const { createDseListeningController } = require('../控制器/DSE精听控制器');
const { createDseReadingController } = require('../控制器/DSE精读控制器');
const { createDiagnosisController } = require('../控制器/学情诊断控制器');
const { createSpeechController } = require('../控制器/语音服务控制器');
const { createDictController } = require('../控制器/查词翻译控制器');
const { createVocabController } = require('../控制器/单词本控制器');

function createApiRouter({ acpClient }) {
  const speech = createSpeechController();
  const homework = createHomeworkController({ acpClient });
  const homeworkFeedback = createHomeworkFeedbackController();
  const essay = createEssayController({ acpClient });
  const speaking = createSpeakingController({ acpClient });
  const dseSpeaking = createDseSpeakingController({ acpClient });
  const dseListening = createDseListeningController({ acpClient });
  const dseReading = createDseReadingController({ acpClient });
  const diagnosis = createDiagnosisController({ acpClient });
  const dict = createDictController({ acpClient });
  const vocab = createVocabController();
  const chat = createHealthAndChatController({
    acpClient,
    isTtsAvailable: speech.isTtsAvailable,
    getDictCacheStats: dict.getCacheStats
  });

  const routes = new Map([
    ['GET /api/health', chat.handleHealth],
    ['POST /api/chat', chat.handleChat],
    ['POST /api/chat/stream', chat.handleChatStream],
    ['POST /api/homework/evaluate', homework.handleEvaluate],
    ['POST /api/homework/recognize', homework.handleRecognize],
    ['POST /api/homework/suggest-questions', homework.handleSuggestQuestions],
    ['GET /api/homework/feedback', homeworkFeedback.handleList],
    ['POST /api/homework/feedback', homeworkFeedback.handleSubmit],
    ['PATCH /api/homework/feedback', homeworkFeedback.handleUpdate],
    ['POST /api/homework/feedback/handle', homeworkFeedback.handleUpdate],
    ['DELETE /api/homework/feedback', homeworkFeedback.handleDelete],
    ['POST /api/homework/feedback/delete', homeworkFeedback.handleDelete],
    ['POST /api/homework/feedback/reset', homeworkFeedback.handleReset],
    ['POST /api/essay/analyze', essay.handleAnalyze],
    ['POST /api/essay/polish', essay.handlePolish],
    ['POST /api/speaking/evaluate', speaking.handleEvaluate],
    ['POST /api/speaking/aria', speaking.handleAria],
    ['POST /api/speaking/mock', speaking.handleMock],
    ['POST /api/speaking/translate', speaking.handleTranslate],
    ['POST /api/dse/speaking', dseSpeaking.handleDseSpeaking],
    ['POST /api/dse/listening', dseListening.handleDseListening],
    ['POST /api/dse/reading', dseReading.handleDseReading],
    ['POST /api/diagnosis/analyze/stream', diagnosis.handleAnalyzeStream],
    ['POST /api/diagnosis/analyze', diagnosis.handleAnalyze],
    ['POST /api/diagnosis/practice', diagnosis.handlePractice],
    ['POST /api/dict/lookup', dict.handleLookup],
    ['GET /api/dict/suggest', dict.handleSuggest],
    ['POST /api/dict/suggest', dict.handleSuggest],
    ['POST /api/dict/photo-analyze', dict.handlePhotoAnalyze],
    ['POST /api/dict/photo-vision', dict.handlePhotoVision],
    ['GET /api/vocab/tags', vocab.handleTags],
    ['GET /api/vocab/books', vocab.handleBooks],
    ['GET /api/vocab/book-words', vocab.handleBookWords],
    ['GET /api/vocab/word-detail', vocab.handleWordDetail],
    ['POST /api/recognize', speech.handleRecognize],
    ['GET /api/tts', speech.handleTts],
    ['POST /api/tts', speech.handleTts]
  ]);

  function dispatchApi(req, res) {
    const pathname = (req.url || '/').split('?')[0];
    const handler = routes.get(`${req.method} ${pathname}`);
    if (!handler) return false;
    handler(req, res);
    return true;
  }

  dispatchApi.flushCaches = () => dict.flushCacheSync();

  return dispatchApi;
}

module.exports = { createApiRouter };

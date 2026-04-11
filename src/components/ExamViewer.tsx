import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { evaluationService } from '../services/evaluation.service';
import { X, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import './ExamViewer.css';

interface Question {
  id: string;
  text: string;
  type: string;
  options: { id: string; text: string }[];
}

interface ExamViewerProps {
  courseId: number;
  examId: string; // The evaluationRefId
  title: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ExamViewer({ courseId, examId, title, onClose, onSuccess }: ExamViewerProps) {
  const { showToast } = useApp();
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<'intro' | 'questions' | 'result'>('intro');
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);

  const startExam = async () => {
    setLoading(true);
    try {
      const startRes = await evaluationService.startAttempt({ courseId, evaluationRefId: examId });
      if (startRes.data.success && startRes.data.data?.id) {
        const attId = startRes.data.data.id;
        setAttemptId(attId);
        
        const qRes = await evaluationService.getQuestions(attId);
        setQuestions(qRes.data.data || []);
        setStep('questions');
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Error al iniciar el examen', 'error');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const submitExam = async () => {
    if (!attemptId) return;
    setLoading(true);
    try {
      // formatting answers as required by AttemptSubmitRequest
      const ansArray = Object.entries(answers).map(([questionId, selectedOptionId]) => ({
        questionId,
        selectedOptionId
      }));
      
      const submitRes = await evaluationService.submitAttempt(attemptId, ansArray);
      
      const resData = submitRes.data.data;
      setResult(resData);
      setStep('result');
      
      if (resData.passed) {
        onSuccess();
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Error al enviar el examen', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="module-modal-overlay">
      <div className="module-modal exam-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px', width: '95%' }}>
        <div className="module-modal-header">
          <h3 className="module-modal-title">📝 {title}</h3>
          <button className="module-modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className="module-modal-body" style={{ padding: '2rem' }}>
          {step === 'intro' && (
            <div className="exam-intro" style={{ textAlign: 'center' }}>
              <h2>Instrucciones del Examen</h2>
              <p className="text-muted" style={{ margin: '1rem 0 2rem' }}>
                Estás a punto de iniciar la evaluación. Asegúrate de tener tiempo suficiente para completarlo.
                Una vez iniciado, no podrás pausarlo.
              </p>
              <button 
                className="btn btn-primary btn-lg" 
                onClick={startExam} 
                disabled={loading}
              >
                {loading ? 'Preparando...' : 'Iniciar Evaluación'}
              </button>
            </div>
          )}

          {step === 'questions' && (
            <div className="exam-questions">
              {questions.map((q, idx) => (
                <div key={q.id} className="exam-question-card" style={{ marginBottom: '2rem', padding: '1.5rem', background: 'var(--color-bg-alt)', borderRadius: '12px' }}>
                  <h4 style={{ marginBottom: '1rem' }}>{idx + 1}. {q.text}</h4>
                  <div className="options-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    {q.options.map(opt => (
                      <label key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.8rem', border: '1px solid var(--color-border)', borderRadius: '8px' }}>
                        <input 
                          type="radio" 
                          name={`q_${q.id}`} 
                          value={opt.id}
                          checked={answers[q.id] === opt.id}
                          onChange={() => setAnswers(prev => ({ ...prev, [q.id]: opt.id }))}
                        />
                        {opt.text}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              
              <div style={{ textAlign: 'right', marginTop: '2rem' }}>
                <button className="btn btn-primary btn-lg" onClick={submitExam} disabled={loading || Object.keys(answers).length < questions.length}>
                  {loading ? 'Enviando...' : 'Enviar Respuestas'}
                </button>
              </div>
            </div>
          )}

          {step === 'result' && result && (
            <div className="exam-result" style={{ textAlign: 'center', padding: '2rem 0' }}>
              {result.passed ? (
                <>
                  <CheckCircle size={64} style={{ color: 'var(--color-success)', margin: '0 auto 1rem' }} />
                  <h2>¡Felicitaciones! Has aprobado.</h2>
                </>
              ) : (
                <>
                  <AlertCircle size={64} style={{ color: 'var(--color-error)', margin: '0 auto 1rem' }} />
                  <h2>No has aprobado esta vez.</h2>
                  <p className="text-muted" style={{ marginTop: '1rem' }}>Puedes intentarlo nuevamente para mejorar tu puntuación.</p>
                </>
              )}
              
              <div style={{ margin: '2rem auto', padding: '1.5rem', background: 'var(--color-bg-alt)', borderRadius: '12px', maxWidth: '400px' }}>
                <h3 style={{ fontSize: '2rem', color: result.passed ? 'var(--color-success)' : 'var(--color-error)' }}>
                  {result.score?.toFixed(2) || 0}%
                </h3>
                <p className="text-muted">Puntuación obtenida</p>
              </div>
              
              <button className="btn btn-primary" onClick={onClose} style={{ marginTop: '1rem' }}>
                Continuar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


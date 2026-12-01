import Icon from './Icon.jsx'
import { OPTION_LETTERS } from '../lib/helpers.js'

export default function AnswerReview({ questions = [], answerKey, answers = {} }) {
  if (!questions.length) return <p className="muted-text">This job posting is no longer available, so the questions cannot be shown.</p>
  return (
    <ol className="review-list">
      {questions.map((question, index) => {
        const chosen = answers[question.id]
        const correctIndex = answerKey?.[question.id]
        const isCorrect = answerKey ? chosen === correctIndex : null
        const optionText = (optionIndex) => optionIndex == null || question.options[optionIndex] == null
          ? 'No answer'
          : `${OPTION_LETTERS[optionIndex]}. ${question.options[optionIndex]}`
        return (
          <li key={question.id} className={`review-item ${isCorrect === true ? 'review-correct' : isCorrect === false ? 'review-incorrect' : ''}`}>
            <div className="review-top">
              <span className="question-number">{index + 1}</span>
              <p>{question.text}</p>
              {isCorrect !== null && (
                <span className="review-mark" aria-label={isCorrect ? 'Correct' : 'Incorrect'}>
                  <Icon name={isCorrect ? 'check' : 'close'} size={14} />
                </span>
              )}
            </div>
            <dl className="review-answers">
              <div><dt>Answer given</dt><dd>{optionText(chosen)}</dd></div>
              {isCorrect === false && <div><dt>Correct answer</dt><dd>{optionText(correctIndex)}</dd></div>}
            </dl>
          </li>
        )
      })}
    </ol>
  )
}

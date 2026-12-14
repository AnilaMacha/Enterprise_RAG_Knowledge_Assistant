from main import ask, Query, chat, embeddings
from ragas import evaluate, EvaluationDataset, SingleTurnSample
from ragas.metrics import faithfulness, answer_relevancy, context_recall
from ragas.llms import LangchainLLMWrapper
from ragas.embeddings import LangchainEmbeddingsWrapper

cases = [
    (
        "How many remote days are allowed?",
        "Up to three days per week with manager approval.",
    ),
    ("When must I submit travel expenses?", "Within 30 days of travel."),
    (
        "Where do I request software access?",
        "In the IT service portal under Software Access.",
    ),
]


def run():
    samples = []
    for question, reference in cases:
        result = ask(Query(question=question))
        samples.append(
            SingleTurnSample(
                user_input=question,
                reference=reference,
                response=result["answer"],
                retrieved_contexts=[s["excerpt"] for s in result["sources"]],
            )
        )
    print(
        evaluate(
            dataset=EvaluationDataset(samples=samples),
            metrics=[faithfulness, answer_relevancy, context_recall],
            llm=LangchainLLMWrapper(chat()),
            embeddings=LangchainEmbeddingsWrapper(embeddings()),
            raise_exceptions=True,
        )
    )


if __name__ == "__main__":
    run()

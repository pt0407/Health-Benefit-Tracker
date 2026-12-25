// "What if your income changes?" on its own page, opened from the matches page.
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import IncomeWhatIf from "../components/matches/IncomeWhatIf.jsx";
import { LinkButton } from "../components/ui/index.jsx";
import { toProfile } from "../lib/quizSchema.js";
import { usePageTitle } from "../lib/usePageTitle.js";
import { getAnswers, getResults, scopeFor } from "../lib/userData.js";

export default function Income() {
  usePageTitle("What if your income changes?");
  const { user } = useAuth();
  const scope = scopeFor(user?.email);
  // Only finished quizzes have results, and the comparison needs every answer.
  const answers = useMemo(() => (getResults(scope) ? getAnswers(scope)?.answers : null), [scope]);

  if (!answers) {
    return (
      <div className="container-page max-w-2xl py-16">
        <h1>No results yet</h1>
        <p className="mt-3 text-lg">Answer the 10 questions first. Civis can then show how a different income would change your benefits.</p>
        <LinkButton to="/quiz" className="mt-8">Take the quiz</LinkButton>
      </div>
    );
  }

  return (
    <div className="container-page max-w-4xl py-8 lg:py-12">
      <Link to="/matches">Back to your matches</Link>
      <h1 className="mt-4">What if your income changes?</h1>
      <p className="mt-4 max-w-[65ch] text-xl">
        A raise can mean losing a benefit worth more than the raise. Move the slider to see which programs you would gain or
        lose, and what you would have in total each year.
      </p>
      <IncomeWhatIf profile={toProfile(answers)} />
    </div>
  );
}

import { AIMessage, BaseMessage, HumanMessage } from '@langchain/core/messages';
import { config } from '@/config';

/**
 * Converts a flat history of [question, answer] pairs sent by the client
 * into an array of LangChain chat messages, limited to the most recent
 * `maxChatHistory` turns.
 */
export function historyToMessages(
  history: Array<[string, string]> = [],
): BaseMessage[] {
  const limited = history.slice(-config.maxChatHistory);

  return limited.flatMap(([question, answer]) => {
    const messages: BaseMessage[] = [new HumanMessage(question)];
    if (answer && answer.trim()) {
      messages.push(new AIMessage(answer));
    }
    return messages;
  });
}

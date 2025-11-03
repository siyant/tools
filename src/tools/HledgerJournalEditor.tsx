import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import type { StylesConfig } from "react-select";
import { cn } from "@/lib/utils";

interface AccountLine {
  account: string;
  amount: string;
  line: number;
}

interface Transaction {
  header: string;
  accounts: AccountLine[];
  startLine: number;
}

interface AccountOption {
  value: string;
  label: string;
}

const STORAGE_KEYS = {
  TRANSACTIONS_TEXT: "hledger-transactions-text",
  ACCOUNT_OPTIONS_TEXT: "hledger-account-options-text",
  FIXED_ACCOUNT: "hledger-fixed-account",
  HIGHLIGHTED_ACCOUNT: "hledger-highlighted-account",
};

const SELECT_WIDTH_CLASS = "min-w-[240px] max-w-[360px]";
const ACCOUNT_ROW_WIDTH_CLASS = "w-full max-w-[460px]";
const buildSelectStyles = (options?: any) => ({}); // TODO- fix styling
const buildSelectStyles1 = (options?: {
  highlight?: boolean;
}): StylesConfig<AccountOption, false> => ({
  container: (base) => ({
    ...base,
    width: "100%",
    minWidth: "280px",
  }),
  control: (base, state) => ({
    ...base,
    minHeight: "34px",
    borderRadius: "0.5rem",
    borderColor: options?.highlight
      ? "hsl(var(--primary))"
      : state.isFocused
        ? "hsl(var(--ring))"
        : "hsl(var(--border))",
    boxShadow: "none",
    backgroundColor: options?.highlight
      ? "hsl(var(--primary) / 0.12)"
      : "hsl(var(--background))",
    ":hover": {
      borderColor: "hsl(var(--ring))",
    },
  }),
  menu: (base) => ({
    ...base,
    zIndex: 40,
    borderRadius: "0.5rem",
    backgroundColor: "hsl(var(--popover))",
    color: "hsl(var(--popover-foreground))",
    boxShadow: "0px 12px 24px rgba(15, 23, 42, 0.18)",
  }),
  menuList: (base) => ({
    ...base,
    backgroundColor: "white", // hsl(var(--popover))
    borderRadius: "0.5rem",
    padding: "0.25rem",
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected
      ? "hsl(var(--primary))"
      : state.isFocused
        ? "lightblue" // hsl(var(--accent))
        : "transparent",
    color: state.isSelected ? "hsl(var(--primary-foreground))" : "inherit",
    borderRadius: "0.375rem",
  }),
  singleValue: (base) => ({
    ...base,
    fontVariantNumeric: "tabular-nums",
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "0 0.5rem",
  }),
  indicatorsContainer: (base) => ({
    ...base,
    padding: "0.25rem",
  }),
});

const toAccountOptions = (text: string): AccountOption[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => ({ value: line, label: line }));

export default function HledgerJournalEditor() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [inputText, setInputText] = useState("");
  const [accountOptionsText, setAccountOptionsText] = useState("");
  const [journalCollapsed, setJournalCollapsed] = useState(false);
  const [accountsCollapsed, setAccountsCollapsed] = useState(false);
  const [configCollapsed, setConfigCollapsed] = useState(false);
  const [fixedAccount, setFixedAccount] = useState<AccountOption | null>(null);
  const [highlightedAccount, setHighlightedAccount] =
    useState<AccountOption | null>(null);

  const parseTransactions = useCallback((text: string): Transaction[] => {
    const lines = text.split("\n");
    const parsed: Transaction[] = [];
    let current: Transaction | null = null;

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();

      if (trimmedLine === "") {
        if (current) {
          parsed.push(current);
          current = null;
        }
        return;
      }

      const isHeader = !line.startsWith(" ") && !line.startsWith("\t");
      if (isHeader) {
        if (current) {
          parsed.push(current);
        }
        current = {
          header: trimmedLine,
          accounts: [],
          startLine: index,
        };
        return;
      }

      if (current) {
        const accountMatch = line.match(/^\s+([^$]+?)\s+(\$[+-]?\d+\.\d+)/);
        if (accountMatch) {
          current.accounts.push({
            account: accountMatch[1].trim(),
            amount: accountMatch[2],
            line: index,
          });
        }
      }
    });

    if (current) {
      parsed.push(current);
    }

    return parsed;
  }, []);

  const accountOptions = useMemo(
    () => toAccountOptions(accountOptionsText),
    [accountOptionsText],
  );

  const ensureAccountOptionExists = useCallback((rawAccount: string) => {
    const newAccount = rawAccount.trim();
    if (!newAccount) {
      return;
    }

    setAccountOptionsText((previous) => {
      const existingOptions = toAccountOptions(previous);
      const alreadyExists = existingOptions.some(
        (option) => option.value === newAccount,
      );
      if (alreadyExists) {
        return previous;
      }

      const trimmedPrevious = previous.trimEnd();
      const nextText =
        trimmedPrevious.length > 0
          ? `${trimmedPrevious}\n${newAccount}`
          : newAccount;
      localStorage.setItem(STORAGE_KEYS.ACCOUNT_OPTIONS_TEXT, nextText);
      return nextText;
    });
  }, []);

  useEffect(() => {
    const savedTransactionsText = localStorage.getItem(
      STORAGE_KEYS.TRANSACTIONS_TEXT,
    );
    const savedAccountOptionsText = localStorage.getItem(
      STORAGE_KEYS.ACCOUNT_OPTIONS_TEXT,
    );
    const savedFixedAccount = localStorage.getItem(STORAGE_KEYS.FIXED_ACCOUNT);
    const savedHighlightedAccount = localStorage.getItem(
      STORAGE_KEYS.HIGHLIGHTED_ACCOUNT,
    );

    if (savedTransactionsText) {
      setInputText(savedTransactionsText);
      setTransactions(parseTransactions(savedTransactionsText));
    }

    if (savedAccountOptionsText) {
      setAccountOptionsText(savedAccountOptionsText);
      const parsedOptions = toAccountOptions(savedAccountOptionsText);

      if (savedFixedAccount) {
        const match = parsedOptions.find(
          (option) => option.value === savedFixedAccount,
        );
        if (match) {
          setFixedAccount(match);
        }
      }

      if (savedHighlightedAccount) {
        const match = parsedOptions.find(
          (option) => option.value === savedHighlightedAccount,
        );
        if (match) {
          setHighlightedAccount(match);
        }
      }
    }
  }, [parseTransactions]);

  useEffect(() => {
    if (fixedAccount) {
      const match = accountOptions.find(
        (option) => option.value === fixedAccount.value,
      );
      if (!match) {
        setFixedAccount(null);
        localStorage.setItem(STORAGE_KEYS.FIXED_ACCOUNT, "");
      } else if (match !== fixedAccount) {
        setFixedAccount(match);
      }
    }

    if (highlightedAccount) {
      const match = accountOptions.find(
        (option) => option.value === highlightedAccount.value,
      );
      if (!match) {
        setHighlightedAccount(null);
        localStorage.setItem(STORAGE_KEYS.HIGHLIGHTED_ACCOUNT, "");
      } else if (match !== highlightedAccount) {
        setHighlightedAccount(match);
      }
    }
  }, [accountOptions, fixedAccount, highlightedAccount]);

  const updateAccount = (
    transactionIndex: number,
    accountIndex: number,
    newAccount: string,
  ) => {
    const updatedTransactions = [...transactions];
    updatedTransactions[transactionIndex].accounts[accountIndex].account =
      newAccount;
    setTransactions(updatedTransactions);

    const lines = inputText.split("\n");
    const transaction = updatedTransactions[transactionIndex];
    const accountLine = transaction.accounts[accountIndex];
    const currentLine = lines[accountLine.line] ?? "";
    const indentMatch = currentLine.match(/^\s+/);
    const indent = indentMatch ? indentMatch[0] : "    ";
    const trailingSpaces =
      currentLine.length -
      indent.length -
      accountLine.amount.length -
      newAccount.length;
    const spacer = " ".repeat(Math.max(2, trailingSpaces));
    lines[accountLine.line] =
      `${indent}${newAccount}${spacer}${accountLine.amount}`;
    const updatedText = lines.join("\n");
    setInputText(updatedText);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS_TEXT, updatedText);
  };

  const handleTransactionsChange = (
    event: ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const newText = event.target.value;
    setInputText(newText);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS_TEXT, newText);
    setTransactions(parseTransactions(newText));
  };

  const handleAccountOptionsChange = (
    event: ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const text = event.target.value;
    setAccountOptionsText(text);
    localStorage.setItem(STORAGE_KEYS.ACCOUNT_OPTIONS_TEXT, text);
  };

  const handleFixedAccountChange = (option: AccountOption | null) => {
    setFixedAccount(option);
    localStorage.setItem(STORAGE_KEYS.FIXED_ACCOUNT, option?.value ?? "");
  };

  const handleHighlightedAccountChange = (option: AccountOption | null) => {
    setHighlightedAccount(option);
    localStorage.setItem(STORAGE_KEYS.HIGHLIGHTED_ACCOUNT, option?.value ?? "");
  };

  const sidePanelCollapsed =
    journalCollapsed && accountsCollapsed && configCollapsed;

  return (
    <div className="mx-auto min-h-screen max-w-6xl p-6">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold">hledger Transaction Editor</h1>
        <p className="text-sm text-muted-foreground">
          Paste journal entries, pick accounts, and copy the updated text back
          into your ledger.
        </p>
      </header>

      <div
        className={cn(
          "grid grid-cols-1 gap-6 md:gap-8",
          sidePanelCollapsed
            ? "lg:grid-cols-[minmax(220px,260px)_minmax(0,1fr)]"
            : "lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]",
        )}
      >
        <aside>
          <div
            className={cn(
              "space-y-6 rounded-lg border bg-card p-4",
              "md:sticky md:top-20 md:max-h-[calc(100vh-120px)] md:overflow-auto",
            )}
          >
            <section>
              <button
                type="button"
                className="flex w-full items-center justify-between text-left font-semibold"
                onClick={() => setJournalCollapsed((value) => !value)}
              >
                <span>Transactions Journal</span>
                <span className="text-xs text-muted-foreground">
                  {journalCollapsed ? "Expand" : "Collapse"}
                </span>
              </button>
              {!journalCollapsed && (
                <textarea
                  className="mt-3 h-60 w-full rounded-md border border-input bg-background p-3 font-mono text-sm shadow-sm"
                  value={inputText}
                  onChange={handleTransactionsChange}
                  placeholder="Paste your hledger transactions journal file here"
                />
              )}
            </section>

            <section>
              <button
                type="button"
                className="flex w-full items-center justify-between text-left font-semibold"
                onClick={() => setAccountsCollapsed((value) => !value)}
              >
                <span>Account Names</span>
                <span className="text-xs text-muted-foreground">
                  {accountsCollapsed ? "Expand" : "Collapse"}
                </span>
              </button>
              {!accountsCollapsed && (
                <div className="mt-3 space-y-3 text-sm">
                  <p className="text-muted-foreground">
                    Run{" "}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
                      hledger accounts | pbcopy
                    </code>{" "}
                    to copy your accounts list.
                  </p>
                  <textarea
                    className="h-60 w-full rounded-md border border-input bg-background p-3 font-mono text-sm shadow-sm"
                    value={accountOptionsText}
                    onChange={handleAccountOptionsChange}
                    placeholder="Paste your account names here (one per line)"
                  />
                </div>
              )}
            </section>

            <section>
              <button
                type="button"
                className="flex w-full items-center justify-between text-left font-semibold"
                onClick={() => setConfigCollapsed((value) => !value)}
              >
                <span>Config</span>
                <span className="text-xs text-muted-foreground">
                  {configCollapsed ? "Expand" : "Collapse"}
                </span>
              </button>
              {!configCollapsed && (
                <div className="mt-3 space-y-4 text-sm">
                  <div className="space-y-1">
                    <label className="font-medium">Fixed account</label>
                    <Select
                      className={cn("w-full", SELECT_WIDTH_CLASS)}
                      classNamePrefix="account"
                      options={accountOptions}
                      value={fixedAccount}
                      onChange={handleFixedAccountChange}
                      isClearable
                      placeholder="Select fixed account"
                      styles={buildSelectStyles()}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-medium">Highlight account</label>
                    <Select
                      className={cn("w-full", SELECT_WIDTH_CLASS)}
                      classNamePrefix="account"
                      options={accountOptions}
                      value={highlightedAccount}
                      onChange={handleHighlightedAccountChange}
                      isClearable
                      placeholder="Select highlight account"
                      styles={buildSelectStyles()}
                    />
                  </div>
                </div>
              )}
            </section>
          </div>
        </aside>

        <main>
          <div
            className={cn(
              "space-y-3",
              sidePanelCollapsed && "md:mx-auto md:w-[min(780px,100%)]",
            )}
          >
            <h2 className="text-lg font-semibold">Transactions Editor</h2>
            {transactions.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Paste a journal in the left panel to edit account postings.
              </p>
            )}
            <div>
              {transactions.map((transaction, tIndex) => {
                const transactionHasHighlight = transaction.accounts.some(
                  (account) => highlightedAccount?.value === account.account,
                );

                return (
                  <div
                    key={`${transaction.startLine}-${transaction.header}`}
                    className={cn(
                      "space-y-1 px-4 py-2",
                      transactionHasHighlight &&
                        "rounded-md bg-primary/25 dark:bg-primary/20",
                    )}
                  >
                    <div className="font-semibold">{transaction.header}</div>
                    <div className="space-y-1">
                      {transaction.accounts.map((account, aIndex) => {
                        const isHighlighted =
                          highlightedAccount?.value === account.account;
                        const hasAccount = accountOptions.some(
                          (option) => option.value === account.account,
                        );
                        const selectOptions = hasAccount
                          ? accountOptions
                          : [
                              {
                                value: account.account,
                                label: account.account,
                              },
                              ...accountOptions,
                            ];
                        const selectedOption = selectOptions.find(
                          (option) => option.value === account.account,
                        );

                        return (
                          <div
                            key={`${account.line}-${account.account}-${aIndex}`}
                            className={cn(
                              "flex items-center text-sm",
                              ACCOUNT_ROW_WIDTH_CLASS,
                            )}
                          >
                            <div className="flex w-full items-center gap-3">
                              {fixedAccount?.value === account.account ? (
                                <span className="flex-1 truncate">
                                  {account.account}
                                </span>
                              ) : (
                                <CreatableSelect
                                  className={cn("flex-1", SELECT_WIDTH_CLASS)}
                                  classNamePrefix="account"
                                  options={selectOptions}
                                  value={selectedOption}
                                  onChange={(option) =>
                                    updateAccount(
                                      tIndex,
                                      aIndex,
                                      option?.value ?? account.account,
                                    )
                                  }
                                  onCreateOption={(rawValue) => {
                                    const createdAccount = rawValue.trim();
                                    if (!createdAccount) {
                                      return;
                                    }
                                    ensureAccountOptionExists(createdAccount);
                                    updateAccount(
                                      tIndex,
                                      aIndex,
                                      createdAccount,
                                    );
                                  }}
                                  placeholder="Select account"
                                  styles={buildSelectStyles({
                                    highlight: isHighlighted,
                                  })}
                                />
                              )}
                              <span className="ml-auto font-mono text-xs tabular-nums">
                                {account.amount}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

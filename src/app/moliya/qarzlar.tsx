// QARZLAR — men olgan va men bergan qarzlar, qisman to'lovlar, muddat va qoldiq.

import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { DateField } from "@/components/form/DateField";
import { TextField } from "@/components/form/TextField";
import {
  Card,
  ProgressBar,
  SectionTitle,
  Stat,
  useBlockStyles,
} from "@/components/ui/Blocks";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { debtRemaining, debtSummary } from "@/features/finance/analytics";
import { useFinanceStore } from "@/features/finance/store";
import type { Debt, DebtDirection } from "@/features/finance/types";
import { addDaysISO, formatShortDate, todayISO } from "@/lib/dates";
import { confirmAction } from "@/lib/confirm";
import { showError } from "@/lib/dialog";
import {
  formatAmountInput,
  formatNumber,
  isValidAmount,
  parseAmountInput,
} from "@/lib/money";
import { useColors } from "@/theme";

function DebtCard({ debt }: { debt: Debt }) {
  const b = useBlockStyles();
  const colors = useColors();
  const { addDebtPayment, deleteDebtPayment, deleteDebt } = useFinanceStore();
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState("");
  const today = todayISO();
  const left = debtRemaining(debt);
  const overdue = left > 0 && debt.dueDate && debt.dueDate < today;
  const paidPct = ((debt.amount - left) / debt.amount) * 100;

  const addPay = () => {
    const v = parseAmountInput(pay);
    if (!isValidAmount(v)) return showError("Summani kiriting");
    if (v > left)
      return showError(
        `Qoldiq ${formatNumber(left)} so‘m — undan ko‘p bo‘lmasin`,
      );
    addDebtPayment(debt.id, v, today);
    setPay("");
  };
  const remove = async () => {
    if (
      await confirmAction({
        title: "Qarzni o‘chirish",
        message: `${debt.person}: ${formatNumber(debt.amount)} so‘m — yozuv o‘chiriladi.`,
        confirmText: "O‘chirish",
        destructive: true,
      })
    )
      deleteDebt(debt.id);
  };

  return (
    <Card>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={{ gap: 6 }}
        accessibilityRole="button"
        accessibilityLabel={`${debt.person}, qoldiq ${formatNumber(left)} so‘m`}
        accessibilityState={{ expanded: open }}
      >
        <View style={b.between}>
          <Text style={[b.title, b.flex]} numberOfLines={1}>
            {left === 0 ? "✅ " : ""}
            {debt.person}
          </Text>
          <Text
            style={[
              b.title,
              {
                color:
                  left === 0
                    ? colors.textMuted
                    : debt.direction === "oldim"
                      ? colors.red
                      : colors.green,
              },
            ]}
          >
            {formatNumber(left)}
          </Text>
        </View>
        <Text style={[b.muted, overdue ? { color: colors.red } : null]}>
          {formatNumber(debt.amount)} so‘m · {formatShortDate(debt.date)}
          {debt.dueDate
            ? ` · qaytarish: ${formatShortDate(debt.dueDate)}${overdue ? " (muddati o‘tgan!)" : ""}`
            : ""}
          {debt.note ? ` · ${debt.note}` : ""}
        </Text>
        <ProgressBar percent={paidPct} tone="green" />
      </Pressable>
      {open && (
        <View style={{ gap: 8 }}>
          {debt.payments.map((p) => (
            <View key={p.id} style={b.between}>
              <Text style={b.text}>
                {formatShortDate(p.date)} — {formatNumber(p.amount)} so‘m
              </Text>
              <Pressable
                onPress={() => deleteDebtPayment(debt.id, p.id)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="To‘lovni o‘chirish"
              >
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          {left > 0 && (
            <>
              <TextField
                label={
                  debt.direction === "oldim" ? "Qaytardim" : "Qaytarib berishdi"
                }
                value={pay}
                onChangeText={(v) => setPay(formatAmountInput(v))}
                keyboardType="number-pad"
                placeholder={formatNumber(left)}
              />
              <View style={b.wrap}>
                <Button
                  title="To‘lov qo‘shish"
                  icon="add"
                  onPress={addPay}
                  style={b.flex}
                />
                <Button
                  title="To‘liq yopish"
                  icon="checkmark-done"
                  variant="secondary"
                  onPress={() => addDebtPayment(debt.id, left, today)}
                  style={b.flex}
                />
              </View>
            </>
          )}
          <Button
            title="O‘chirish"
            icon="trash-outline"
            variant="danger"
            onPress={remove}
          />
        </View>
      )}
    </Card>
  );
}

export default function DebtsScreen() {
  const b = useBlockStyles();
  const { debts, addDebt } = useFinanceStore();
  const today = todayISO();
  const summary = useMemo(() => debtSummary(debts, today), [debts, today]);
  const [show, setShow] = useState(false);
  const [direction, setDirection] = useState<DebtDirection>("berdim");
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const create = () => {
    const v = parseAmountInput(amount);
    if (!person.trim() || !isValidAmount(v))
      return showError("Ism va summani kiriting");
    addDebt({
      direction,
      person: person.trim().slice(0, 60),
      amount: v,
      date: today,
      dueDate,
      note: note.trim().slice(0, 120),
    });
    setPerson("");
    setAmount("");
    setNote("");
    setDueDate(null);
    setShow(false);
  };

  const active = debts.filter((d) => debtRemaining(d) > 0);
  const closed = debts.filter((d) => debtRemaining(d) === 0);

  return (
    <KeyboardAvoidingView
      style={b.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        contentContainerStyle={b.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ flexDirection: "row" }}>
          <Stat
            value={formatNumber(summary.owedToMe)}
            label="sizga qaytarishadi"
            tone="green"
          />
          <Stat
            value={formatNumber(summary.iOwe)}
            label="siz qaytarasiz"
            tone="red"
          />
          <Stat
            value={String(summary.overdue)}
            label="muddati o‘tgan"
            tone={summary.overdue ? "red" : "textMuted"}
          />
        </Card>
        {show ? (
          <Card>
            <SegmentedControl
              options={[
                { value: "berdim", label: "Qarzga berdim" },
                { value: "oldim", label: "Qarz oldim" },
              ]}
              value={direction}
              onChange={setDirection}
              accessibilityLabel="Qarz turi"
            />
            <TextField
              label={direction === "berdim" ? "Kimga" : "Kimdan"}
              value={person}
              onChangeText={setPerson}
              placeholder="Ism"
            />
            <TextField
              label="Summa"
              value={amount}
              onChangeText={(v) => setAmount(formatAmountInput(v))}
              keyboardType="number-pad"
              placeholder="100 000"
            />
            <DateField
              label="Qaytarish muddati"
              value={dueDate}
              onChange={setDueDate}
              quickOptions={[
                { label: "Muddatsiz", value: null },
                { label: "1 hafta", value: addDaysISO(7) },
                { label: "1 oy", value: addDaysISO(30) },
              ]}
            />
            <TextField
              label="Izoh"
              optional
              value={note}
              onChangeText={setNote}
            />
            <Button title="Saqlash" icon="checkmark" onPress={create} />
          </Card>
        ) : (
          <Button title="Yangi qarz" icon="add" onPress={() => setShow(true)} />
        )}
        <Text style={b.muted}>
          Qarzlar balansdan alohida hisoblanadi — kim qancha qarz ekani va
          qachon qaytarish kerakligi esdan chiqmaydi. Muddatlar moliyaviy
          kalendarda ko‘rinadi.
        </Text>

        <SectionTitle>Faol qarzlar</SectionTitle>
        {active.length === 0 ? (
          <EmptyState icon="people-outline" title="Faol qarz yo‘q" />
        ) : (
          active.map((d) => <DebtCard key={d.id} debt={d} />)
        )}
        {closed.length > 0 && (
          <>
            <SectionTitle>Yopilganlar</SectionTitle>
            {closed.map((d) => (
              <DebtCard key={d.id} debt={d} />
            ))}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

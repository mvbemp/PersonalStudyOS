// AKADEMIK STATISTIKA — GPA, fanlar bo'yicha natijalar, davomat (dars jadvalidan), baholar.

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { useScheduleStore } from "@/features/schedule/store";
import { getDayName, getLessonsForDay } from "@/features/schedule/utils";
import {
  Card,
  ProgressBar,
  SectionTitle,
  Stat,
  toneForPercent,
  useStudyStyles,
} from "@/features/studyCenter/components/ui";
import { useAcademicStore, useQuizStore } from "@/features/studyCenter/stores";
import { useScheduleSubjects } from "@/features/studyCenter/subjects";
import {
  addDaysISO,
  formatShortDate,
  fromISODate,
  todayISO,
} from "@/lib/dates";
import {
  ATTENDANCE_STATUSES,
  attendanceRate,
  computeGpa,
  GRADE_TYPES,
  subjectResults,
  type AttendanceStatus,
} from "@/lib/gpa";
import { normalize } from "@/lib/search";
import {
  makeStyles,
  radius,
  spacing,
  typography,
  useColors,
  type Tone,
} from "@/theme";

const STATUS_TONE: Record<AttendanceStatus, Tone> = {
  keldi: "green",
  kechikdi: "amber",
  kelmadi: "red",
  sababli: "blue",
};

export default function AcademicScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const lessons = useScheduleStore((x) => x.lessons);
  const { grades, attendance, scale, credits, markAttendance, setCredits } =
    useAcademicStore();
  const { quizzes, attempts } = useQuizStore();
  const subjects = useScheduleSubjects();
  const [date, setDate] = useState(todayISO());
  const [open, setOpen] = useState<string | null>(null);

  const results = useMemo(
    () => subjectResults(subjects, grades, attendance, scale, credits),
    [subjects, grades, attendance, scale, credits],
  );
  const gpa = computeGpa(results);
  const att = attendanceRate(attendance);
  const dayLessons = getLessonsForDay(lessons, fromISODate(date).getDay());
  const quizAvg = (subject: string) => {
    const mine = attempts.filter(
      (a) => normalize(a.subject) === normalize(subject),
    );
    return mine.length
      ? Math.round(
          (mine.reduce((n, a) => n + a.correct / a.total, 0) / mine.length) *
            100,
        )
      : null;
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Card style={{ flexDirection: "row" }}>
        <Stat
          value={gpa === null ? "—" : gpa.toFixed(2)}
          label={`GPA / ${scale.maxPoints}`}
          tone="green"
        />
        <Stat
          value={att === null ? "—" : `${att}%`}
          label="davomat"
          tone={toneForPercent(att)}
        />
        <Stat
          value={String(
            attendance.filter((a) => a.status === "kelmadi").length,
          )}
          label="qoldirilgan"
          tone="red"
        />
      </Card>
      <Pressable
        onPress={() => router.push("/oquv-markazi/baholash")}
        style={s.row}
        accessibilityRole="button"
        accessibilityLabel="Baholash tizimini sozlash"
      >
        <Ionicons name="options-outline" size={16} color={colors.blue} />
        <Text style={styles.link}>Baholash tizimi: {scale.name}</Text>
      </Pressable>

      {/* Davomat */}
      <SectionTitle>Davomat</SectionTitle>
      <Card>
        <View style={s.between}>
          <Pressable
            onPress={() => setDate(addDaysISO(-1, fromISODate(date)))}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Oldingi kun"
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={s.title}>
            {date === todayISO() ? "Bugun" : formatShortDate(date)} ·{" "}
            {getDayName(fromISODate(date).getDay())}
          </Text>
          <Pressable
            onPress={() => setDate(addDaysISO(1, fromISODate(date)))}
            disabled={date >= todayISO()}
            style={date >= todayISO() && { opacity: 0.3 }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Keyingi kun"
          >
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>
        {dayLessons.length === 0 && (
          <Text style={s.muted}>Bu kunda dars yo‘q.</Text>
        )}
        {dayLessons.map((l) => {
          const mark = attendance.find(
            (a) => a.lessonId === l.id && a.date === date,
          )?.status;
          return (
            <View key={l.id} style={styles.lesson}>
              <Text style={s.text}>
                {l.start} · {l.subject}
              </Text>
              <View style={s.wrap}>
                {ATTENDANCE_STATUSES.map((st) => {
                  const on = mark === st.value;
                  const tone = colors[STATUS_TONE[st.value]];
                  return (
                    <Pressable
                      key={st.value}
                      onPress={() =>
                        markAttendance(
                          l.id,
                          l.subject,
                          date,
                          on ? null : st.value,
                        )
                      }
                      style={[
                        styles.chip,
                        on && {
                          backgroundColor: tone + "26",
                          borderColor: tone,
                        },
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`${l.subject}: ${st.label}`}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          on && { color: colors.text, fontWeight: "700" },
                        ]}
                      >
                        {st.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </Card>

      {/* Fanlar */}
      <SectionTitle
        right={
          <Text
            style={styles.link}
            onPress={() => router.push("/oquv-markazi/baho")}
          >
            + Baho
          </Text>
        }
      >
        Fanlar bo‘yicha natijalar
      </SectionTitle>
      {results.length === 0 && (
        <Text style={s.muted}>
          Fanlar dars jadvalidan olinadi. Baho qo‘shsangiz, shu yerda ko‘rinadi.
        </Text>
      )}
      {results.map((r) => {
        const expanded = open === r.subject;
        const qa = quizAvg(r.subject);
        const subjectGrades = grades
          .filter((g) => g.subject === r.subject)
          .sort((a, b) => (a.date < b.date ? 1 : -1));
        return (
          <Card key={r.subject}>
            <Pressable
              onPress={() => setOpen(expanded ? null : r.subject)}
              style={{ gap: 6 }}
              accessibilityRole="button"
              accessibilityLabel={`Fan: ${r.subject}`}
              accessibilityState={{ expanded }}
            >
              <View style={s.between}>
                <Text style={[s.title, s.flex]} numberOfLines={1}>
                  {r.subject}
                </Text>
                <Text
                  style={[
                    s.title,
                    { color: colors[toneForPercent(r.percent)] },
                  ]}
                >
                  {r.band ? r.band.label : "—"}
                </Text>
              </View>
              <Text style={s.muted}>
                {[
                  r.percent !== null ? `${r.percent}%` : "baho yo‘q",
                  `${r.gradesCount} ta baho`,
                  r.attendance !== null ? `davomat ${r.attendance}%` : null,
                  r.absences ? `${r.absences} qoldirilgan` : null,
                  qa !== null ? `testlar ${qa}%` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              {r.percent !== null && (
                <ProgressBar
                  percent={r.percent}
                  tone={toneForPercent(r.percent)}
                />
              )}
            </Pressable>
            {expanded && (
              <View style={styles.details}>
                <View style={s.between}>
                  <Text style={s.text}>Kredit</Text>
                  <View style={s.row}>
                    <Pressable
                      onPress={() =>
                        setCredits(r.subject, Math.max(0, r.credits - 1))
                      }
                      style={styles.step}
                      accessibilityRole="button"
                      accessibilityLabel="Kreditni kamaytirish"
                    >
                      <Ionicons name="remove" size={18} color={colors.text} />
                    </Pressable>
                    <Text
                      style={[s.title, { minWidth: 24, textAlign: "center" }]}
                    >
                      {r.credits}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setCredits(r.subject, Math.min(30, r.credits + 1))
                      }
                      style={styles.step}
                      accessibilityRole="button"
                      accessibilityLabel="Kreditni oshirish"
                    >
                      <Ionicons name="add" size={18} color={colors.text} />
                    </Pressable>
                  </View>
                </View>
                {subjectGrades.map((g) => (
                  <Pressable
                    key={g.id}
                    onPress={() =>
                      router.push({
                        pathname: "/oquv-markazi/baho",
                        params: { id: g.id },
                      })
                    }
                    style={s.between}
                    accessibilityRole="button"
                    accessibilityLabel={`Baho: ${g.title}`}
                  >
                    <Text style={[s.text, s.flex]} numberOfLines={1}>
                      {g.title} ·{" "}
                      {GRADE_TYPES.find((t) => t.value === g.type)?.label}
                      {g.weight !== 1 ? ` ×${g.weight}` : ""}
                    </Text>
                    <Text style={s.muted}>
                      {g.score}/{g.maxScore} · {formatShortDate(g.date)}
                    </Text>
                  </Pressable>
                ))}
                <Button
                  title="Baho qo‘shish"
                  icon="add"
                  variant="secondary"
                  onPress={() =>
                    router.push({
                      pathname: "/oquv-markazi/baho",
                      params: { subject: r.subject },
                    })
                  }
                />
              </View>
            )}
          </Card>
        );
      })}
      {quizzes.length > 0 && (
        <Text style={s.muted}>
          «testlar» — AI testlaridagi o‘rtacha natija (GPA ga kirmaydi).
        </Text>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  link: { ...typography.footnote, fontWeight: "700", color: colors.blue },
  lesson: {
    gap: 6,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceLight,
    justifyContent: "center",
  },
  chipText: { ...typography.footnote, color: colors.textMuted },
  details: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  step: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceLight,
    alignItems: "center",
    justifyContent: "center",
  },
}));

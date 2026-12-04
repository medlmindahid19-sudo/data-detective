import io
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from rest_framework.views import APIView
from analysis.models import Analysis
VERD = {"reliable": "Données fiables", "partial": "Données partiellement fiables", "unreliable": "Données non fiables"}
SEV = {"high": "Critique", "medium": "Modérée", "low": "Faible"}
def table(rows, widths=None):
    t = Table(rows, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a8a")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), .25, colors.grey), ("FONTSIZE", (0, 0), (-1, -1), 8), ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    return t

class ReportPDF(APIView):
    def get(self, r, pk):
        a = get_object_or_404(Analysis, pk=pk, owner=r.user); st = getSampleStyleSheet(); P = lambda t, s="BodyText": Paragraph(t, st[s])
        buf = io.BytesIO(); doc = SimpleDocTemplate(buf, pagesize=A4, title="Rapport Data Detective")
        crit = {k: v for k, v in a.criteria.items() if v is not None}
        dr = Drawing(400, 150); bc = VerticalBarChart(); bc.x, bc.y, bc.width, bc.height = 30, 20, 340, 110
        bc.data = [list(crit.values())]; bc.categoryAxis.categoryNames = list(crit.keys()); bc.valueAxis.valueMin, bc.valueAxis.valueMax = 0, 100
        bc.bars[0].fillColor = colors.HexColor("#2563eb"); dr.add(bc)
        s = a.stats; el = [P("Data Detective — Rapport d'analyse", "Title"),
            P(f"Fichier : {a.dataset.name}<br/>Date : {a.created_at:%d/%m/%Y %H:%M}<br/>Responsable : {a.owner.email}"),
            P(f"Score de qualité : {a.score}/100 — {VERD.get(a.verdict)}", "Heading2"),
            P(f"{s['rows']} lignes, {s['cols']} colonnes, {s['anomalies']} anomalie(s), {s['missing_pct']} % de valeurs manquantes, {s['duplicates']} doublon(s)."),
            P("Règles exécutées : " + ", ".join(s["rules_executed"])), Spacer(1, 8), dr,
            P("Limites de vérification", "Heading3")] + [P("• " + l) for l in a.limits]
        el += [P("Anomalies et recommandations", "Heading2"), table([["Gravité", "Colonne", "Lignes", "Problème", "Recommandation", "Statut"]] +
            [[SEV[x.severity], P(x.column), x.count, P(x.description), P(x.recommendation), x.status] for x in a.anomalies.all()],
            [48, 60, 35, 160, 150, 45])]
        el += [P("Historique des décisions", "Heading2"), table([["Date", "Utilisateur", "Action", "Colonne", "Ancienne", "Nouvelle", "Détail", "Motif"]] +
            [[f"{l.created_at:%d/%m %H:%M}", P(l.user.email), l.action, P(l.column), l.old_value, l.new_value, P(l.detail), P(l.reason)] for l in a.logs.order_by("created_at")])]
        doc.build(el); res = HttpResponse(buf.getvalue(), content_type="application/pdf")
        res["Content-Disposition"] = f'attachment; filename="rapport_{a.id}.pdf"'; return res

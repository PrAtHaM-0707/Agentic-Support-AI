import time

from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.logger import app_logger
from app.db.deps import get_db
from app.graphs.ticket_flow import ticket_graph
from app.models.ticket import Ticket
from app.schemas.ticket import TicketCreate

router = APIRouter(prefix="/tickets", tags=["tickets"])


async def process_ticket_async(ticket_id: int, content: str, db: Session):
    """Background task to process ticket asynchronously"""
    try:
        result = ticket_graph.invoke({"content": content})

        ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
        if ticket:
            analysis = result.get("analysis", {})
            evaluation = result.get("evaluation", {})

            ticket.category = analysis.get("category")
            ticket.priority = analysis.get("urgency")
            ticket.sentiment = analysis.get("sentiment")

            if evaluation and "quality" in evaluation:
                quality = evaluation["quality"]
                ticket.ai_confidence = int(quality.get("overall_score", 0) * 10)

            db.commit()
    except Exception as e:
        app_logger.error(f"Error processing ticket {ticket_id}: {e}")


@router.post("/")
async def create_ticket(
    data: TicketCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """
    Create and process a support ticket with advanced agentic workflow

    Features:
    - Multi-agent orchestration with LangGraph
    - RAG-based context retrieval
    - Tool execution (payment checks, refunds, etc.)
    - Planning and self-correction
    - Quality evaluation and guardrails
    - Async processing for better performance
    """

    ticket = Ticket(
        user_id=current_user.id,
        content=data.content,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    app_logger.info(f"\n{'=' * 50}\n🎫 NEW TICKET RECEIVED\n{'=' * 50}")
    app_logger.info(f"Prompt: '{data.content}'")
    app_logger.info("Starting Agentic Workflow...")

    start_time = time.time()
    result = ticket_graph.invoke({"content": data.content})
    end_time = time.time()

    processing_time = round(end_time - start_time, 2)
    app_logger.info(
        f"\n{'=' * 50}\n✅ WORKFLOW COMPLETED IN {processing_time}s\n{'=' * 50}\n"
    )

    analysis = result.get("analysis", {})
    action = result.get("action")
    response = result.get("response")
    plan = result.get("plan", {})
    tools_used = result.get("tools_used", [])
    evaluation = result.get("evaluation", {})

    if not response and action == "escalate":
        response = (
            "Your request has been escalated to a human agent for immediate assistance."
        )

    ticket.category = analysis.get("category")
    ticket.priority = analysis.get("urgency")
    ticket.sentiment = analysis.get("sentiment")
    ticket.action = action
    ticket.response = response

    if evaluation and "quality" in evaluation:
        quality = evaluation["quality"]
        ticket.ai_confidence = int(quality.get("overall_score", 0) * 10)

    db.commit()

    return {
        "id": ticket.id,
        "content": ticket.content,
        "analysis": analysis,
        "plan": {
            "complexity": plan.get("complexity"),
            "steps_count": len(plan.get("steps", [])),
            "estimated_resolution": plan.get("estimated_resolution"),
        },
        "action": action,
        "response": response,
        "tools_used": tools_used,
        "evaluation": {
            "quality_score": evaluation.get("quality", {}).get("overall_score"),
            "guardrails_passed": evaluation.get("guardrails", {}).get("passed"),
            "iteration_count": result.get("iteration_count", 0),
        },
        "metadata": {
            "category": ticket.category,
            "priority": ticket.priority,
            "sentiment": ticket.sentiment,
            "ai_confidence": ticket.ai_confidence,
        },
    }


@router.get("/")
def list_tickets(
    skip: int = 0,
    limit: int = 12,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """List current user's tickets with pagination"""
    query = (
        db.query(Ticket)
        .filter(Ticket.user_id == current_user.id)
        .order_by(Ticket.created_at.desc())
    )
    total = query.count()
    items = query.offset(skip).limit(limit).all()

    return {
        "items": [
            {
                "id": t.id,
                "content": t.content,
                "response": t.response,
                "action": t.action,
                "category": t.category,
                "priority": t.priority,
                "sentiment": t.sentiment,
                "ai_confidence": t.ai_confidence,
                "created_at": t.created_at,
            }
            for t in items
        ],
        "total": total,
        "has_more": skip + len(items) < total,
    }


@router.get("/me")
def my_profile(current_user=Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "role": current_user.role,
    }


@router.get("/{ticket_id}")
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get ticket details"""
    ticket = (
        db.query(Ticket)
        .filter(Ticket.id == ticket_id, Ticket.user_id == current_user.id)
        .first()
    )

    if not ticket:
        return {"error": "Ticket not found"}

    return {
        "id": ticket.id,
        "content": ticket.content,
        "category": ticket.category,
        "priority": ticket.priority,
        "sentiment": ticket.sentiment,
        "ai_confidence": ticket.ai_confidence,
        "created_at": ticket.created_at,
    }

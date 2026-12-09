from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class BasicState(TypedDict, total=False):
    task: str
    module: str
    plan: str

# Node: State 읽기 -> 일부 State 업데이트 반환

def resolve_module(state: BasicState) -> dict:
    task = state["task"].lower()
    return {"module": "landing" if "landing" in task else "unknown"}

def make_plan(state: BasicState) -> dict:
    return {"plan": f"{state['module']} 페이지 관련 파일을 우선 조사"}

basic_builder = StateGraph(BasicState)
basic_builder.add_node("resolve", resolve_module)
basic_builder.add_node("plan", make_plan)
basic_builder.add_edge(START, "resolve")
basic_builder.add_edge("resolve", "plan")
basic_builder.add_edge("plan", END)

basic_graph = basic_builder.compile()
basic_result = basic_graph.invoke({"task": "Landing 검색 UI 개발"})
print(basic_result)
print(basic_graph.get_graph())
assert basic_result["module"] == "landing"
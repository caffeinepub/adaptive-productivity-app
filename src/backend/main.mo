import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Order "mo:core/Order";
import Iter "mo:core/Iter";

actor {
  type ProductivitySession = {
    timestamp : Int;
    energyLevel : Nat;
    plannedWorkDuration : Nat;
    actualWorkDuration : Nat;
    breakDuration : Nat;
    completed : Bool;
    timeOfDay : Text;
    distractionCount : Nat;
  };

  module ProductivitySession {
    public func compare(session1 : ProductivitySession, session2 : ProductivitySession) : Order.Order {
      Int.compare(session1.timestamp, session2.timestamp);
    };
  };

  let userSessions = Map.empty<Principal, List.List<ProductivitySession>>();

  public shared ({ caller }) func saveSession(session : ProductivitySession) : async () {
    let newSession : ProductivitySession = session;

    let sessions = switch (userSessions.get(caller)) {
      case (null) { List.empty<ProductivitySession>() };
      case (?sessions) { sessions };
    };

    sessions.add(session);
    userSessions.add(caller, sessions);
  };

  public query ({ caller }) func getSessions() : async [ProductivitySession] {
    switch (userSessions.get(caller)) {
      case (null) { [] };
      case (?sessions) {
        sessions.toArray().sort();
      };
    };
  };

  public shared ({ caller }) func clearSessions() : async () {
    if (not userSessions.containsKey(caller)) {
      Runtime.trap("User has no sessions to delete");
    };
    userSessions.remove(caller);
  };
};
